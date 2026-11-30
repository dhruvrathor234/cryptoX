export type DexNetworkId = 'BSC' | 'ARB' | 'ETH';

export interface DexTokenConfig {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  isNative?: boolean;
}

interface DexChainConfig {
  network: DexNetworkId;
  chainId: number;
  name: string;
  rpcUrl: string;
  nativeSymbol: string;
  explorerUrl: string;
  dexBadges: string[];
  tokens: DexTokenConfig[];
}

const NATIVE_TOKEN_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';

export const DEX_CHAINS: Record<DexNetworkId, DexChainConfig> = {
  BSC: {
    network: 'BSC',
    chainId: 56,
    name: 'BNB Smart Chain',
    rpcUrl: 'https://bsc-rpc.publicnode.com',
    nativeSymbol: 'BNB',
    explorerUrl: 'https://bscscan.com',
    dexBadges: ['PancakeSwap V3', 'ParaSwap', 'Thena'],
    tokens: [
      { symbol: 'BNB', name: 'BNB (Native)', address: NATIVE_TOKEN_ADDRESS, decimals: 18, isNative: true },
      { symbol: 'USDT', name: 'Tether USD (BEP20)', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
      { symbol: 'USDC', name: 'USD Coin (BEP20)', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
      { symbol: 'BTCB', name: 'Bitcoin BEP20', address: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c', decimals: 18 },
      { symbol: 'ETH', name: 'Binance-Peg ETH', address: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8', decimals: 18 },
      { symbol: 'CAKE', name: 'PancakeSwap Token', address: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82', decimals: 18 },
      { symbol: 'SOL', name: 'Solana (Wormhole)', address: '0x570A5D26f7765Ecb712C0924E4De545B89fD43dF', decimals: 18 },
      { symbol: 'XRP', name: 'XRP Token (BEP20)', address: '0x1D2F0da169ceB9fC7B3144628dB156f3F6c60dBE', decimals: 18 },
    ],
  },
  ARB: {
    network: 'ARB',
    chainId: 42161,
    name: 'Arbitrum One',
    rpcUrl: 'https://arbitrum-one-rpc.publicnode.com',
    nativeSymbol: 'ETH',
    explorerUrl: 'https://arbiscan.io',
    dexBadges: ['Uniswap V3', 'Camelot', 'ParaSwap'],
    tokens: [
      { symbol: 'ETH', name: 'Ether (Native)', address: NATIVE_TOKEN_ADDRESS, decimals: 18, isNative: true },
      { symbol: 'USDT', name: 'Tether USD', address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', decimals: 6 },
      { symbol: 'USDC', name: 'USD Coin', address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6 },
      { symbol: 'WBTC', name: 'Wrapped Bitcoin', address: '0x2f2a2543B76A4166549F7aab2e75Bef0aefC5B0f', decimals: 8 },
      { symbol: 'ARB', name: 'Arbitrum', address: '0x912CE59144191C1204E64559FE8253a0e49E6548', decimals: 18 },
      { symbol: 'LINK', name: 'Chainlink', address: '0xf97f4df75117a78c1A5a0DBb814Af92458539FB4', decimals: 18 },
      { symbol: 'UNI', name: 'Uniswap', address: '0xFa7F8980b0f1E64A2062791cc3b0871572f1F7f0', decimals: 18 },
    ],
  },
  ETH: {
    network: 'ETH',
    chainId: 1,
    name: 'Ethereum Mainnet',
    rpcUrl: 'https://ethereum-rpc.publicnode.com',
    nativeSymbol: 'ETH',
    explorerUrl: 'https://etherscan.io',
    dexBadges: ['Uniswap V3', 'Curve', 'ParaSwap'],
    tokens: [
      { symbol: 'ETH', name: 'Ether (Native)', address: NATIVE_TOKEN_ADDRESS, decimals: 18, isNative: true },
      { symbol: 'USDT', name: 'Tether USD', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
      { symbol: 'USDC', name: 'USD Coin', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6 },
      { symbol: 'WBTC', name: 'Wrapped Bitcoin', address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', decimals: 8 },
      { symbol: 'LINK', name: 'Chainlink', address: '0x514910771AF9Ca656af840dff83E8264EcF986CA', decimals: 18 },
      { symbol: 'UNI', name: 'Uniswap', address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', decimals: 18 },
      { symbol: 'PEPE', name: 'Pepe', address: '0x6982508145454Ce325dDbE47a25d4ec3d2311933', decimals: 18 },
    ],
  },
};

function isValidEvmAddress(addr: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(addr.trim());
}

function parseDecimalToUnits(amountDecimal: string, decimals: number): bigint {
  const cleaned = amountDecimal.trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error('Enter a valid positive swap amount.');
  }
  const [whole, frac = ''] = cleaned.split('.');
  const fracPadded = (frac + '0'.repeat(decimals)).slice(0, decimals);
  const units = BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fracPadded || '0');
  if (units <= 0n) {
    throw new Error('Swap amount must be greater than zero.');
  }
  return units;
}

function formatUnitsToDecimal(rawUnits: string | bigint, decimals: number, precision = 8): string {
  const val = typeof rawUnits === 'bigint' ? rawUnits : BigInt(rawUnits || '0');
  if (val <= 0n) return '0';
  const div = 10n ** BigInt(decimals);
  const whole = val / div;
  const rem = val % div;
  if (rem === 0n) return whole.toString();
  const fracStr = rem.toString().padStart(decimals, '0').slice(0, precision).replace(/0+$/, '');
  return fracStr ? `${whole.toString()}.${fracStr}` : whole.toString();
}

async function rpcCall<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const json = (await res.json()) as { result?: T; error?: { message?: string } };
    if (json.error) throw new Error(json.error.message || 'RPC error');
    return json.result as T;
  } finally {
    clearTimeout(timer);
  }
}

export function getDexCatalog() {
  return Object.values(DEX_CHAINS).map(({ network, chainId, name, nativeSymbol, explorerUrl, dexBadges, tokens }) => ({
    network,
    chainId,
    name,
    nativeSymbol,
    explorerUrl,
    dexBadges,
    tokens,
  }));
}

export function resolveDexChainAndTokens(networkRaw: string, srcSymbolRaw: string, destSymbolRaw: string) {
  const network = networkRaw.toUpperCase().trim() as DexNetworkId;
  const chain = DEX_CHAINS[network];
  if (!chain) {
    throw new Error(`Unsupported DEX chain: ${networkRaw}. Choose BSC, ARB, or ETH.`);
  }
  const srcSymbol = srcSymbolRaw.toUpperCase().trim();
  const destSymbol = destSymbolRaw.toUpperCase().trim();
  const srcToken = chain.tokens.find((t) => t.symbol === srcSymbol);
  const destToken = chain.tokens.find((t) => t.symbol === destSymbol);
  if (!srcToken) throw new Error(`Token ${srcSymbol} is not enabled on ${chain.name}.`);
  if (!destToken) throw new Error(`Token ${destSymbol} is not enabled on ${chain.name}.`);
  if (srcToken.symbol === destToken.symbol) throw new Error('Select two different tokens to swap.');
  return { chain, srcToken, destToken };
}

export async function getWalletTokenBalances(networkRaw: string, walletAddress: string) {
  const network = networkRaw.toUpperCase().trim() as DexNetworkId;
  const chain = DEX_CHAINS[network];
  if (!chain) throw new Error(`Unsupported network: ${networkRaw}`);
  if (!isValidEvmAddress(walletAddress)) throw new Error('Invalid MetaMask wallet address.');
  const paddedAddr = walletAddress.toLowerCase().replace(/^0x/, '').padStart(64, '0');

  const results = await Promise.all(
    chain.tokens.map(async (tok) => {
      try {
        let hexBal = '0x0';
        if (tok.isNative) {
          hexBal = await rpcCall<string>(chain.rpcUrl, 'eth_getBalance', [walletAddress, 'latest']);
        } else {
          hexBal = await rpcCall<string>(chain.rpcUrl, 'eth_call', [
            { to: tok.address, data: `0x70a08231${paddedAddr}` },
            'latest',
          ]);
        }
        const raw = BigInt(hexBal && hexBal !== '0x' ? hexBal : '0x0');
        const formatted = Number(formatUnitsToDecimal(raw, tok.decimals, 6));
        return {
          symbol: tok.symbol,
          address: tok.address,
          decimals: tok.decimals,
          formattedBalance: Number.isFinite(formatted) ? formatted : 0,
        };
      } catch {
        return {
          symbol: tok.symbol,
          address: tok.address,
          decimals: tok.decimals,
          formattedBalance: 0,
        };
      }
    })
  );

  return { network, chainId: chain.chainId, balances: results };
}

async function getTokenBalanceUnits(rpcUrl: string, token: DexTokenConfig, walletAddress: string): Promise<bigint> {
  if (token.isNative) {
    const hex = await rpcCall<string>(rpcUrl, 'eth_getBalance', [walletAddress, 'latest']);
    return BigInt(hex && hex !== '0x' ? hex : '0x0');
  }
  const paddedAddr = walletAddress.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const hex = await rpcCall<string>(rpcUrl, 'eth_call', [
    { to: token.address, data: `0x70a08231${paddedAddr}` },
    'latest',
  ]);
  return BigInt(hex && hex !== '0x' ? hex : '0x0');
}

async function getTokenAllowanceUnits(
  rpcUrl: string,
  tokenAddress: string,
  ownerAddress: string,
  spenderAddress: string
): Promise<bigint> {
  const ownerPad = ownerAddress.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const spenderPad = spenderAddress.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const hex = await rpcCall<string>(rpcUrl, 'eth_call', [
    { to: tokenAddress, data: `0xdd62ed3e${ownerPad}${spenderPad}` },
    'latest',
  ]);
  return BigInt(hex && hex !== '0x' ? hex : '0x0');
}

interface ParaSwapPriceRoute {
  srcToken: string;
  destToken: string;
  srcAmount: string;
  destAmount: string;
  gasCostUSD?: string;
  tokenTransferProxy?: string;
  contractAddress: string;
  bestRoute?: Array<{
    swaps?: Array<{
      swapExchanges?: Array<{
        exchange: string;
        percent?: number;
      }>;
    }>;
  }>;
}

async function fetchParaSwapPriceRoute(params: {
  chainId: number;
  srcToken: DexTokenConfig;
  destToken: DexTokenConfig;
  srcAmountUnits: bigint;
}): Promise<ParaSwapPriceRoute> {
  const qs = new URLSearchParams({
    srcToken: params.srcToken.address,
    destToken: params.destToken.address,
    amount: params.srcAmountUnits.toString(),
    srcDecimals: String(params.srcToken.decimals),
    destDecimals: String(params.destToken.decimals),
    side: 'SELL',
    network: String(params.chainId),
    partner: 'cryptox',
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`https://api.paraswap.io/prices?${qs.toString()}`, { signal: controller.signal });
    const data = (await res.json()) as { priceRoute?: ParaSwapPriceRoute; error?: string };
    if (!res.ok || !data.priceRoute) {
      throw new Error(data.error || 'No live DEX liquidity route available for this pair/amount.');
    }
    return data.priceRoute;
  } finally {
    clearTimeout(timer);
  }
}

function formatPriceRouteSummary(params: {
  chain: DexChainConfig;
  srcToken: DexTokenConfig;
  destToken: DexTokenConfig;
  amountDecimal: string;
  slippageBps: number;
  partnerAddress: string;
  partnerFeeBps: number;
  priceRoute: ParaSwapPriceRoute;
}) {
  const destStr = formatUnitsToDecimal(params.priceRoute.destAmount, params.destToken.decimals, 8);
  const srcNum = Number(params.amountDecimal);
  const destNum = Number(destStr);
  const executionPrice = srcNum > 0 ? destNum / srcNum : 0;

  const slipMult = BigInt(Math.max(1, 10000 - params.slippageBps));
  const minUnits = (BigInt(params.priceRoute.destAmount) * slipMult) / 10000n;
  const minDestAmount = formatUnitsToDecimal(minUnits, params.destToken.decimals, 8);

  const exchangeSet = new Set<string>();
  for (const branch of params.priceRoute.bestRoute || []) {
    for (const sw of branch.swaps || []) {
      for (const ex of sw.swapExchanges || []) {
        if (ex.exchange) exchangeSet.add(ex.exchange);
      }
    }
  }

  return {
    aggregator: 'ParaSwap' as const,
    network: params.chain.network,
    chainId: params.chain.chainId,
    srcToken: params.srcToken,
    destToken: params.destToken,
    srcAmount: params.amountDecimal,
    destAmount: destStr,
    minDestAmount,
    executionPrice,
    routeExchanges: exchangeSet.size > 0 ? Array.from(exchangeSet).slice(0, 4) : params.chain.dexBadges.slice(0, 2),
    gasCostUsd: Number(parseFloat(params.priceRoute.gasCostUSD || '0').toFixed(4)) || 0,
    partnerFeeBps: isValidEvmAddress(params.partnerAddress) ? params.partnerFeeBps : 0,
    partnerAddress: isValidEvmAddress(params.partnerAddress) ? params.partnerAddress : '',
    spender: params.priceRoute.tokenTransferProxy || params.priceRoute.contractAddress,
    explorerUrl: params.chain.explorerUrl,
  };
}

export async function getDexQuote(params: {
  network: string;
  srcSymbol: string;
  destSymbol: string;
  amountDecimal: string;
  slippageBps?: number;
  partnerAddress?: string;
  partnerFeeBps?: number;
}) {
  const { chain, srcToken, destToken } = resolveDexChainAndTokens(
    params.network,
    params.srcSymbol,
    params.destSymbol
  );
  const srcUnits = parseDecimalToUnits(params.amountDecimal, srcToken.decimals);
  const slippageBps = Math.min(500, Math.max(10, Number(params.slippageBps) || 100));
  const partnerAddress = (params.partnerAddress || '').trim();
  const partnerFeeBps = isValidEvmAddress(partnerAddress)
    ? Math.min(100, Math.max(0, Number(params.partnerFeeBps ?? 25)))
    : 0;

  const priceRoute = await fetchParaSwapPriceRoute({
    chainId: chain.chainId,
    srcToken,
    destToken,
    srcAmountUnits: srcUnits,
  });

  return formatPriceRouteSummary({
    chain,
    srcToken,
    destToken,
    amountDecimal: params.amountDecimal.trim(),
    slippageBps,
    partnerAddress,
    partnerFeeBps,
    priceRoute,
  });
}

export async function buildDexSwapTransaction(params: {
  network: string;
  srcSymbol: string;
  destSymbol: string;
  amountDecimal: string;
  userAddress: string;
  slippageBps?: number;
  partnerAddress?: string;
  partnerFeeBps?: number;
}) {
  const { chain, srcToken, destToken } = resolveDexChainAndTokens(
    params.network,
    params.srcSymbol,
    params.destSymbol
  );
  const userAddress = params.userAddress.trim();
  if (!isValidEvmAddress(userAddress)) {
    throw new Error('Connect a valid MetaMask EVM address (0x...) before swapping.');
  }

  const srcUnits = parseDecimalToUnits(params.amountDecimal, srcToken.decimals);
  const slippageBps = Math.min(500, Math.max(10, Number(params.slippageBps) || 100));
  const partnerAddress = (params.partnerAddress || '').trim();
  const partnerFeeBps = isValidEvmAddress(partnerAddress)
    ? Math.min(100, Math.max(0, Number(params.partnerFeeBps ?? 25)))
    : 0;

  // Verify user's real on-chain balance before constructing calldata
  const walletUnits = await getTokenBalanceUnits(chain.rpcUrl, srcToken, userAddress);
  if (walletUnits < srcUnits) {
    const avblStr = formatUnitsToDecimal(walletUnits, srcToken.decimals, 6);
    throw new Error(
      `Insufficient ${srcToken.symbol} in your MetaMask wallet on ${chain.name} (Available: ${avblStr} ${srcToken.symbol}).`
    );
  }

  const priceRoute = await fetchParaSwapPriceRoute({
    chainId: chain.chainId,
    srcToken,
    destToken,
    srcAmountUnits: srcUnits,
  });

  const quote = formatPriceRouteSummary({
    chain,
    srcToken,
    destToken,
    amountDecimal: params.amountDecimal.trim(),
    slippageBps,
    partnerAddress,
    partnerFeeBps,
    priceRoute,
  });

  const spender = priceRoute.tokenTransferProxy || priceRoute.contractAddress;

  // For ERC-20 / BEP-20 tokens, ensure sufficient allowance is granted to ParaSwap router
  if (!srcToken.isNative) {
    const allowance = await getTokenAllowanceUnits(chain.rpcUrl, srcToken.address, userAddress, spender);
    if (allowance < srcUnits) {
      const spenderPad = spender.toLowerCase().replace(/^0x/, '').padStart(64, '0');
      const approveAmtHex = srcUnits.toString(16).padStart(64, '0');
      return {
        needsApproval: true,
        spender,
        approveTx: {
          from: userAddress,
          to: srcToken.address,
          value: '0x0',
          data: `0x095ea7b3${spenderPad}${approveAmtHex}`,
          chainId: chain.chainId,
        },
        quote,
      };
    }
  }

  const txPayload: Record<string, unknown> = {
    srcToken: priceRoute.srcToken,
    destToken: priceRoute.destToken,
    srcAmount: priceRoute.srcAmount,
    slippage: slippageBps,
    priceRoute,
    userAddress,
  };

  if (partnerFeeBps > 0 && isValidEvmAddress(partnerAddress)) {
    txPayload.partner = 'cryptox';
    txPayload.partnerAddress = partnerAddress;
    txPayload.partnerFeeBps = partnerFeeBps;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`https://api.paraswap.io/transactions/${chain.chainId}?ignoreChecks=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(txPayload),
      signal: controller.signal,
    });
    const built = (await res.json()) as {
      from?: string;
      to?: string;
      value?: string;
      data?: string;
      chainId?: number;
      error?: string;
    };

    if (!res.ok || !built.to || !built.data) {
      throw new Error(built.error || 'Failed to build DEX swap calldata.');
    }

    if (built.to.toLowerCase() !== priceRoute.contractAddress.toLowerCase()) {
      throw new Error('Router address verification mismatch. Swap aborted for safety.');
    }

    const valBig = BigInt(built.value || '0');
    return {
      needsApproval: false,
      spender,
      swapTx: {
        from: userAddress,
        to: built.to,
        value: `0x${valBig.toString(16)}`,
        data: built.data,
        chainId: chain.chainId,
      },
      quote,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getDexTxReceiptStatus(networkRaw: string, txHashRaw: string) {
  const network = networkRaw.toUpperCase().trim() as DexNetworkId;
  const chain = DEX_CHAINS[network];
  if (!chain) throw new Error(`Unsupported network: ${networkRaw}`);
  const txHash = txHashRaw.trim();
  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    throw new Error('Invalid EVM transaction hash.');
  }

  const receipt = await rpcCall<{ status?: string; blockNumber?: string } | null>(
    chain.rpcUrl,
    'eth_getTransactionReceipt',
    [txHash]
  );

  if (!receipt || !receipt.blockNumber) {
    return {
      confirmed: false,
      status: 'PENDING' as const,
      explorerUrl: `${chain.explorerUrl}/tx/${txHash}`,
    };
  }

  return {
    confirmed: receipt.status === '0x1',
    status: receipt.status === '0x1' ? ('CONFIRMED' as const) : ('REVERTED' as const),
    blockNumber: parseInt(receipt.blockNumber, 16),
    explorerUrl: `${chain.explorerUrl}/tx/${txHash}`,
  };
}

