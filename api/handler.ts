import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { verifyOnChainDeposit } from '../server/blockchainVerifier.ts';
import {
  buildDexSwapTransaction,
  getDexCatalog,
  getDexQuote,
  getDexTxReceiptStatus,
  getWalletTokenBalances,
} from '../server/dexAggregator.ts';

interface ReqLike extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ResLike extends ServerResponse {
  status?: (code: number) => ResLike;
  json?: (payload: unknown) => void;
}

function sendJson(res: ResLike, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode);
    res.json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function loadFirebaseConfig(): { projectId: string; apiKey: string; firestoreDatabaseId: string } | null {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string; apiKey?: string; firestoreDatabaseId?: string };
    if (parsed.projectId && parsed.apiKey && parsed.firestoreDatabaseId) {
      return {
        projectId: parsed.projectId,
        apiKey: parsed.apiKey,
        firestoreDatabaseId: parsed.firestoreDatabaseId,
      };
    }
  } catch {
    // ignore missing config
  }
  return null;
}

const FB_CONFIG = loadFirebaseConfig();

async function verifyFirebaseBearerToken(authHeader?: string): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FB_CONFIG) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FB_CONFIG.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { users?: Array<{ localId?: string; emailVerified?: boolean }> };
    const u = data.users?.[0];
    if (!u?.localId || !u.emailVerified) return null;
    return u.localId;
  } catch {
    return null;
  }
}

async function resolveCustodyWallets(authHeader?: string) {
  const envEvm = (process.env.EXCHANGE_EVM_WALLET || '').trim();
  const envBtc = (process.env.EXCHANGE_BTC_WALLET || '').trim();
  let fsEvm = '';
  let fsBtc = '';

  if ((!envEvm || !envBtc) && authHeader?.startsWith('Bearer ') && FB_CONFIG) {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FB_CONFIG.projectId
      )}/databases/${encodeURIComponent(FB_CONFIG.firestoreDatabaseId)}/documents/config/custody`;
      const res = await fetch(url, { headers: { Authorization: authHeader } });
      if (res.ok) {
        const doc = (await res.json()) as {
          fields?: { evmAddress?: { stringValue?: string }; btcAddress?: { stringValue?: string } };
        };
        fsEvm = (doc.fields?.evmAddress?.stringValue || '').trim();
        fsBtc = (doc.fields?.btcAddress?.stringValue || '').trim();
      }
    } catch {
      // ignore
    }
  }

  const evmAddress = envEvm || fsEvm;
  const btcAddress = envBtc || fsBtc;
  const source = envEvm || envBtc ? 'env' : evmAddress || btcAddress ? 'firestore' : 'unconfigured';
  return { evmAddress, btcAddress, source };
}

async function readJsonBody(req: ReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>;
  const chunks: Buffer[] = [];
  for await (const ch of req) {
    chunks.push(typeof ch === 'string' ? Buffer.from(ch) : ch);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export default async function handler(req: ReqLike, res: ResLike) {
  const fullUrl = new URL(req.url || '/api/health', 'http://localhost');
  const routeQuery = req.query?.route;
  const routeSuffix = Array.isArray(routeQuery) ? routeQuery[0] : routeQuery;
  const apiPath = routeSuffix ? `/${routeSuffix.replace(/^\/+/, '')}` : fullUrl.pathname.replace(/^\/api/, '') || '/';
  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;

  if (apiPath === '/health') {
    return sendJson(res, 200, { status: 'ok', runtime: 'vercel-serverless', timestamp: Date.now() });
  }

  if (apiPath === '/custody') {
    const custody = await resolveCustodyWallets(authHeader);
    return sendJson(res, 200, custody);
  }

  if (apiPath === '/dex/tokens') {
    return sendJson(res, 200, { chains: getDexCatalog() });
  }

  if (apiPath === '/dex/balances') {
    try {
      const network = fullUrl.searchParams.get('network') || 'BSC';
      const address = fullUrl.searchParams.get('address') || '';
      const result = await getWalletTokenBalances(network, address);
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Unable to fetch wallet balances.' });
    }
  }

  if (apiPath === '/dex/receipt') {
    try {
      const network = fullUrl.searchParams.get('network') || 'BSC';
      const txHash = fullUrl.searchParams.get('txHash') || '';
      const status = await getDexTxReceiptStatus(network, txHash);
      return sendJson(res, 200, status);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Unable to check transaction receipt.' });
    }
  }

  if (apiPath === '/dex/quote' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const custody = await resolveCustodyWallets(authHeader);
      const feeBps = Math.min(100, Math.max(0, Number(process.env.DEX_PARTNER_FEE_BPS ?? 25) || 0));
      const quote = await getDexQuote({
        network: String(body.network || 'BSC'),
        srcSymbol: String(body.srcSymbol || ''),
        destSymbol: String(body.destSymbol || ''),
        amountDecimal: String(body.amountDecimal ?? ''),
        slippageBps: Number(body.slippageBps) || 100,
        partnerAddress: custody.evmAddress,
        partnerFeeBps: feeBps,
      });
      return sendJson(res, 200, quote);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Unable to fetch live DEX quote.' });
    }
  }

  if (apiPath === '/dex/swap-tx' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const custody = await resolveCustodyWallets(authHeader);
      const feeBps = Math.min(100, Math.max(0, Number(process.env.DEX_PARTNER_FEE_BPS ?? 25) || 0));
      const built = await buildDexSwapTransaction({
        network: String(body.network || 'BSC'),
        srcSymbol: String(body.srcSymbol || ''),
        destSymbol: String(body.destSymbol || ''),
        amountDecimal: String(body.amountDecimal ?? ''),
        userAddress: String(body.userAddress || ''),
        slippageBps: Number(body.slippageBps) || 100,
        partnerAddress: custody.evmAddress,
        partnerFeeBps: feeBps,
      });
      return sendJson(res, 200, built);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Unable to prepare DEX swap transaction.' });
    }
  }

  if (apiPath === '/deposits/verify' && req.method === 'POST') {
    try {
      const verifiedUid = await verifyFirebaseBearerToken(authHeader);
      if (!verifiedUid) {
        return sendJson(res, 401, { error: 'Verified user authentication required to claim deposits.' });
      }
      const body = await readJsonBody(req);
      const network = typeof body.network === 'string' ? body.network.toUpperCase().trim() : '';
      const asset = typeof body.asset === 'string' ? body.asset.toUpperCase().trim() : '';
      const txHash = typeof body.txHash === 'string' ? body.txHash.trim() : '';
      if (!network || !asset || !txHash) {
        return sendJson(res, 400, { error: 'Network, asset, and transaction hash are required.' });
      }
      const custody = await resolveCustodyWallets(authHeader);
      const requiredAddress = network === 'BTC' ? custody.btcAddress : custody.evmAddress;
      if (!requiredAddress) {
        return sendJson(res, 400, {
          error: `Official CryptoX ${network === 'BTC' ? 'Bitcoin' : 'EVM'} custody wallet is not configured yet.`,
        });
      }
      const result = await verifyOnChainDeposit({ network, asset, txHash, expectedAddress: requiredAddress });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'On-chain verification failed.' });
    }
  }

  if (apiPath === '/orders/match') {
    return sendJson(res, 403, {
      error:
        'Synthetic house-counterparty order fills are disabled so exchange custody reserves stay 100% protected. Use Web3 DEX Swap.',
    });
  }

  return sendJson(res, 404, { error: `Unknown API endpoint: ${apiPath}` });
}
