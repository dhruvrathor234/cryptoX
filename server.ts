import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { marketEngine } from './server/marketEngine.ts';
import { verifyOnChainDeposit } from './server/blockchainVerifier.ts';
import {
  buildDexSwapTransaction,
  getDexCatalog,
  getDexQuote,
  getDexTxReceiptStatus,
  getWalletTokenBalances,
} from './server/dexAggregator.ts';

const PORT = 3000;

interface FirebaseClientConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

function loadFirebaseConfig(): FirebaseClientConfig | null {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as Partial<FirebaseClientConfig>;
    if (parsed.projectId && parsed.apiKey && parsed.firestoreDatabaseId) {
      return {
        projectId: parsed.projectId,
        apiKey: parsed.apiKey,
        firestoreDatabaseId: parsed.firestoreDatabaseId,
      };
    }
  } catch {
    // ignore if config file absent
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

async function resolveCustodyWallets(authHeader?: string): Promise<{
  evmAddress: string;
  btcAddress: string;
  source: 'env' | 'firestore' | 'unconfigured';
}> {
  const envEvm = (process.env.EXCHANGE_EVM_WALLET || '').trim();
  const envBtc = (process.env.EXCHANGE_BTC_WALLET || '').trim();
  let fsEvm = '';
  let fsBtc = '';

  if ((!envEvm || !envBtc) && authHeader?.startsWith('Bearer ') && FB_CONFIG) {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FB_CONFIG.projectId
      )}/databases/${encodeURIComponent(FB_CONFIG.firestoreDatabaseId)}/documents/config/custody`;
      const res = await fetch(url, {
        headers: { Authorization: authHeader },
      });
      if (res.ok) {
        const doc = (await res.json()) as {
          fields?: {
            evmAddress?: { stringValue?: string };
            btcAddress?: { stringValue?: string };
          };
        };
        fsEvm = (doc.fields?.evmAddress?.stringValue || '').trim();
        fsBtc = (doc.fields?.btcAddress?.stringValue || '').trim();
      }
    } catch {
      // fallback to env-only
    }
  }

  const evmAddress = envEvm || fsEvm;
  const btcAddress = envBtc || fsBtc;
  const source = envEvm || envBtc ? 'env' : evmAddress || btcAddress ? 'firestore' : 'unconfigured';
  return { evmAddress, btcAddress, source };
}

interface ClientSubscription {
  symbol: string;
  interval: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  app.get('/api/markets', (_req, res) => {
    res.json({ tickers: marketEngine.getAllTickers() });
  });

  app.get('/api/custody', async (req, res) => {
    const custody = await resolveCustodyWallets(req.headers.authorization);
    res.json(custody);
  });

  app.get('/api/depth', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : 'BTCUSDT';
    const norm = marketEngine.normalizeSymbol(symbol);
    if (!marketEngine.getOrderBook(norm)) {
      await marketEngine.prefetchPairData(norm, '1h');
    }
    const ob = marketEngine.getOrderBook(norm);
    if (!ob) {
      res.status(404).json({ error: 'Symbol not found' });
      return;
    }
    res.json(ob);
  });

  app.get('/api/trades', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : 'BTCUSDT';
    const norm = marketEngine.normalizeSymbol(symbol);
    if (marketEngine.getTrades(norm).length === 0) {
      await marketEngine.prefetchPairData(norm, '1h');
    }
    res.json({ trades: marketEngine.getTrades(norm) });
  });

  app.get('/api/klines', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : 'BTCUSDT';
    const interval = typeof req.query.interval === 'string' ? req.query.interval : '1h';
    const limit = Math.min(300, Math.max(10, Number(req.query.limit) || 240));
    const bars = await marketEngine.getKlinesAsync(symbol, interval, limit);
    res.json({ symbol, interval, bars });
  });

  app.get('/api/news', (_req, res) => {
    res.json({ news: marketEngine.getNews() });
  });

  // Real On-Chain Deposit Verification Route (Authoritative Custody Receiver Check)
  app.post('/api/deposits/verify', async (req, res) => {
    try {
      const verifiedUid = await verifyFirebaseBearerToken(req.headers.authorization);
      if (!verifiedUid) {
        res.status(401).json({ error: 'Verified user authentication required to claim deposits.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const network = typeof body.network === 'string' ? body.network.toUpperCase().trim() : '';
      const asset = typeof body.asset === 'string' ? body.asset.toUpperCase().trim() : '';
      const txHash = typeof body.txHash === 'string' ? body.txHash.trim() : '';

      if (!network || !asset || !txHash) {
        res.status(400).json({ error: 'Network, asset, and transaction hash are required.' });
        return;
      }

      const custody = await resolveCustodyWallets(req.headers.authorization);
      const requiredAddress = network === 'BTC' ? custody.btcAddress : custody.evmAddress;
      if (!requiredAddress) {
        res.status(400).json({
          error: `Official CryptoX ${network === 'BTC' ? 'Bitcoin' : 'EVM'} custody wallet is not configured yet. Exchange admin must set it under Account → Exchange Custody or env vars.`,
        });
        return;
      }

      const result = await verifyOnChainDeposit({
        network,
        asset,
        txHash,
        expectedAddress: requiredAddress,
      });
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'On-chain verification failed.',
      });
    }
  });

  // Real On-Chain DEX Aggregator Endpoints (MetaMask + ParaSwap / PancakeSwap / Uniswap)
  app.get('/api/dex/tokens', (_req, res) => {
    res.json({ chains: getDexCatalog() });
  });

  app.get('/api/dex/balances', async (req, res) => {
    try {
      const network = typeof req.query.network === 'string' ? req.query.network : 'BSC';
      const address = typeof req.query.address === 'string' ? req.query.address : '';
      const result = await getWalletTokenBalances(network, address);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to fetch wallet balances.' });
    }
  });

  app.get('/api/dex/receipt', async (req, res) => {
    try {
      const network = typeof req.query.network === 'string' ? req.query.network : 'BSC';
      const txHash = typeof req.query.txHash === 'string' ? req.query.txHash : '';
      const status = await getDexTxReceiptStatus(network, txHash);
      res.json(status);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to check transaction receipt.' });
    }
  });

  app.post('/api/dex/quote', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const network = typeof body.network === 'string' ? body.network : 'BSC';
      const srcSymbol = typeof body.srcSymbol === 'string' ? body.srcSymbol : '';
      const destSymbol = typeof body.destSymbol === 'string' ? body.destSymbol : '';
      const amountDecimal = typeof body.amountDecimal === 'string' ? body.amountDecimal : String(body.amountDecimal ?? '');
      const slippageBps = Number(body.slippageBps) || 100;

      const custody = await resolveCustodyWallets(req.headers.authorization);
      const feeBps = Math.min(100, Math.max(0, Number(process.env.DEX_PARTNER_FEE_BPS ?? 25) || 0));

      const quote = await getDexQuote({
        network,
        srcSymbol,
        destSymbol,
        amountDecimal,
        slippageBps,
        partnerAddress: custody.evmAddress,
        partnerFeeBps: feeBps,
      });
      res.json(quote);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to fetch live DEX quote.' });
    }
  });

  app.post('/api/dex/swap-tx', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const network = typeof body.network === 'string' ? body.network : 'BSC';
      const srcSymbol = typeof body.srcSymbol === 'string' ? body.srcSymbol : '';
      const destSymbol = typeof body.destSymbol === 'string' ? body.destSymbol : '';
      const amountDecimal = typeof body.amountDecimal === 'string' ? body.amountDecimal : String(body.amountDecimal ?? '');
      const userAddress = typeof body.userAddress === 'string' ? body.userAddress : '';
      const slippageBps = Number(body.slippageBps) || 100;

      const custody = await resolveCustodyWallets(req.headers.authorization);
      const feeBps = Math.min(100, Math.max(0, Number(process.env.DEX_PARTNER_FEE_BPS ?? 25) || 0));

      const built = await buildDexSwapTransaction({
        network,
        srcSymbol,
        destSymbol,
        amountDecimal,
        userAddress,
        slippageBps,
        partnerAddress: custody.evmAddress,
        partnerFeeBps: feeBps,
      });
      res.json(built);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to prepare DEX swap transaction.' });
    }
  });

  // Lock synthetic house-counterparty order fills so custody reserves are never at risk
  app.post('/api/orders/match', (_req, res) => {
    res.status(403).json({
      error:
        'Synthetic house-counterparty order fills are disabled so exchange custody reserves stay 100% protected. Use Web3 DEX Swap (MetaMask + ParaSwap/PancakeSwap/Uniswap) to settle trades directly against real on-chain liquidity pools.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const subscriptions = new Map<WebSocket, ClientSubscription>();

  wss.on('connection', async (ws) => {
    const sub: ClientSubscription = { symbol: 'BTCUSDT', interval: '1h' };
    subscriptions.set(ws, sub);
    marketEngine.watchActivePairStream(sub.symbol, sub.interval);

    const klines = await marketEngine.getKlinesAsync(sub.symbol, sub.interval, 240);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'init',
          tickers: marketEngine.getAllTickers(),
          depth: marketEngine.getOrderBook(sub.symbol),
          trades: marketEngine.getTrades(sub.symbol),
          klines,
        })
      );
    }

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          action?: string;
          symbol?: string;
          interval?: string;
        };
        if (msg.action === 'subscribe') {
          const nextSymbol = msg.symbol ? marketEngine.normalizeSymbol(msg.symbol) : sub.symbol;
          const nextInterval = msg.interval || sub.interval;
          sub.symbol = nextSymbol;
          sub.interval = nextInterval;
          marketEngine.watchActivePairStream(nextSymbol, nextInterval);

          await marketEngine.prefetchPairData(nextSymbol, nextInterval);
          const snapKlines = await marketEngine.getKlinesAsync(nextSymbol, nextInterval, 240);

          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'snapshot',
                symbol: nextSymbol,
                interval: nextInterval,
                depth: marketEngine.getOrderBook(nextSymbol),
                trades: marketEngine.getTrades(nextSymbol),
                klines: snapKlines,
              })
            );
          }
        }
      } catch {
        // Ignore malformed WS frames
      }
    });

    ws.on('close', () => {
      subscriptions.delete(ws);
    });
  });

  // Throttled broadcast of live Binance market stream updates (~350ms)
  let pendingTrade: unknown = null;
  let pendingKline: unknown = null;
  let pendingSymbol = '';
  let dirty = false;

  marketEngine.setBroadcastHook((evt) => {
    dirty = true;
    if (evt.symbol) pendingSymbol = evt.symbol;
    if (evt.trade) pendingTrade = evt.trade;
    if (evt.kline) pendingKline = evt.kline;
  });

  setInterval(() => {
    if (!dirty || subscriptions.size === 0) return;
    dirty = false;
    const tickers = marketEngine.getAllTickers();

    for (const [ws, sub] of subscriptions.entries()) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const bars = marketEngine.getKlinesCached(sub.symbol, sub.interval, 2);
      const latestBar =
        pendingKline && pendingSymbol === sub.symbol ? pendingKline : bars[bars.length - 1] ?? null;
      const newTrade = pendingTrade && pendingSymbol === sub.symbol ? pendingTrade : null;

      ws.send(
        JSON.stringify({
          type: 'tick',
          symbol: sub.symbol,
          interval: sub.interval,
          tickers,
          depth: marketEngine.getOrderBook(sub.symbol),
          trade: newTrade,
          kline: latestBar,
        })
      );
    }

    pendingTrade = null;
    pendingKline = null;
  }, 350);

  // Periodic REST sync fallback every 20s
  setInterval(() => {
    void marketEngine.syncAllTickersFromBinance();
  }, 20000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CryptoX Live Exchange server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CryptoX server:', err);
  process.exit(1);
});
