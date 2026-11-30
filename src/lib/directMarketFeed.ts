import type {
  CandleBar,
  MarketTicker,
  MarketTrade,
  NewsItem,
  OrderBookLevel,
  OrderBookSnapshot,
} from '../types/exchange';

interface PairConfig {
  symbol: string;
  rawSymbol: string;
  baseAsset: string;
  quoteAsset: string;
  name: string;
  initialPrice: number;
  tags: string[];
  category: MarketTicker['category'];
  isNew?: boolean;
  tickSize: number;
  stepSize: number;
  leverageMax: number;
}

export const DIRECT_PAIR_CONFIGS: PairConfig[] = [
  { symbol: 'BTC/USDT', rawSymbol: 'BTCUSDT', baseAsset: 'BTC', quoteAsset: 'USDT', name: 'Bitcoin', initialPrice: 59000, tags: ['PoW', 'Payments', 'Vol'], category: 'Layer 1', tickSize: 0.01, stepSize: 0.00001, leverageMax: 10 },
  { symbol: 'ETH/USDT', rawSymbol: 'ETHUSDT', baseAsset: 'ETH', quoteAsset: 'USDT', name: 'Ethereum', initialPrice: 1850, tags: ['Layer 1', 'PoS', 'Smart Contracts'], category: 'Layer 1', tickSize: 0.01, stepSize: 0.0001, leverageMax: 10 },
  { symbol: 'BNB/USDT', rawSymbol: 'BNBUSDT', baseAsset: 'BNB', quoteAsset: 'USDT', name: 'BNB', initialPrice: 548, tags: ['Exchange', 'Layer 1'], category: 'Exchange', tickSize: 0.01, stepSize: 0.001, leverageMax: 10 },
  { symbol: 'SOL/USDT', rawSymbol: 'SOLUSDT', baseAsset: 'SOL', quoteAsset: 'USDT', name: 'Solana', initialPrice: 120, tags: ['Layer 1', 'High Speed'], category: 'Layer 1', tickSize: 0.01, stepSize: 0.01, leverageMax: 10 },
  { symbol: 'XRP/USDT', rawSymbol: 'XRPUSDT', baseAsset: 'XRP', quoteAsset: 'USDT', name: 'Ripple', initialPrice: 0.92, tags: ['Payments'], category: 'Payments', tickSize: 0.0001, stepSize: 1, leverageMax: 5 },
  { symbol: 'SUI/USDT', rawSymbol: 'SUIUSDT', baseAsset: 'SUI', quoteAsset: 'USDT', name: 'Sui', initialPrice: 1.5, tags: ['Layer 1', 'New Listing'], category: 'Layer 1', isNew: true, tickSize: 0.0001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'DOGE/USDT', rawSymbol: 'DOGEUSDT', baseAsset: 'DOGE', quoteAsset: 'USDT', name: 'Dogecoin', initialPrice: 0.15, tags: ['PoW', 'Meme'], category: 'Meme', tickSize: 0.00001, stepSize: 1, leverageMax: 5 },
  { symbol: 'ADA/USDT', rawSymbol: 'ADAUSDT', baseAsset: 'ADA', quoteAsset: 'USDT', name: 'Cardano', initialPrice: 0.45, tags: ['Layer 1', 'PoS'], category: 'Layer 1', tickSize: 0.0001, stepSize: 1, leverageMax: 5 },
  { symbol: 'AVAX/USDT', rawSymbol: 'AVAXUSDT', baseAsset: 'AVAX', quoteAsset: 'USDT', name: 'Avalanche', initialPrice: 22, tags: ['Layer 1', 'Subnets'], category: 'Layer 1', tickSize: 0.01, stepSize: 0.01, leverageMax: 5 },
  { symbol: 'LINK/USDT', rawSymbol: 'LINKUSDT', baseAsset: 'LINK', quoteAsset: 'USDT', name: 'Chainlink', initialPrice: 14, tags: ['DeFi', 'Oracle'], category: 'DeFi', tickSize: 0.01, stepSize: 0.01, leverageMax: 5 },
  { symbol: 'UNI/USDT', rawSymbol: 'UNIUSDT', baseAsset: 'UNI', quoteAsset: 'USDT', name: 'Uniswap', initialPrice: 7.5, tags: ['DeFi', 'DEX'], category: 'DeFi', tickSize: 0.01, stepSize: 0.01, leverageMax: 5 },
  { symbol: 'DOT/USDT', rawSymbol: 'DOTUSDT', baseAsset: 'DOT', quoteAsset: 'USDT', name: 'Polkadot', initialPrice: 4.5, tags: ['Layer 1'], category: 'Layer 1', tickSize: 0.001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'ARB/USDT', rawSymbol: 'ARBUSDT', baseAsset: 'ARB', quoteAsset: 'USDT', name: 'Arbitrum', initialPrice: 0.55, tags: ['Layer 2', 'New Listing'], category: 'Layer 2', isNew: true, tickSize: 0.0001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'OP/USDT', rawSymbol: 'OPUSDT', baseAsset: 'OP', quoteAsset: 'USDT', name: 'Optimism', initialPrice: 1.2, tags: ['Layer 2'], category: 'Layer 2', tickSize: 0.001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'LTC/USDT', rawSymbol: 'LTCUSDT', baseAsset: 'LTC', quoteAsset: 'USDT', name: 'Litecoin', initialPrice: 75, tags: ['PoW', 'Payments'], category: 'Payments', tickSize: 0.01, stepSize: 0.01, leverageMax: 5 },
  { symbol: 'PEPE/USDT', rawSymbol: 'PEPEUSDT', baseAsset: 'PEPE', quoteAsset: 'USDT', name: 'Pepe', initialPrice: 0.00001, tags: ['Meme', 'New Listing'], category: 'Meme', isNew: true, tickSize: 0.00000001, stepSize: 1000, leverageMax: 5 },
  { symbol: 'TON/USDT', rawSymbol: 'TONUSDT', baseAsset: 'TON', quoteAsset: 'USDT', name: 'Toncoin', initialPrice: 4.8, tags: ['Layer 1', 'New Listing'], category: 'Layer 1', isNew: true, tickSize: 0.001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'NEAR/USDT', rawSymbol: 'NEARUSDT', baseAsset: 'NEAR', quoteAsset: 'USDT', name: 'NEAR Protocol', initialPrice: 3.5, tags: ['Layer 1', 'AI'], category: 'Layer 1', tickSize: 0.001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'APT/USDT', rawSymbol: 'APTUSDT', baseAsset: 'APT', quoteAsset: 'USDT', name: 'Aptos', initialPrice: 6.2, tags: ['Layer 1', 'Move'], category: 'Layer 1', tickSize: 0.001, stepSize: 0.1, leverageMax: 5 },
  { symbol: 'TRX/USDT', rawSymbol: 'TRXUSDT', baseAsset: 'TRX', quoteAsset: 'USDT', name: 'TRON', initialPrice: 0.22, tags: ['Payments', 'TRC20'], category: 'Payments', tickSize: 0.0001, stepSize: 1, leverageMax: 5 },
  { symbol: 'SHIB/USDT', rawSymbol: 'SHIBUSDT', baseAsset: 'SHIB', quoteAsset: 'USDT', name: 'Shiba Inu', initialPrice: 0.000015, tags: ['Meme'], category: 'Meme', tickSize: 0.00000001, stepSize: 1000, leverageMax: 5 },
  { symbol: 'AAVE/USDT', rawSymbol: 'AAVEUSDT', baseAsset: 'AAVE', quoteAsset: 'USDT', name: 'Aave', initialPrice: 185, tags: ['DeFi', 'Lending'], category: 'DeFi', tickSize: 0.01, stepSize: 0.01, leverageMax: 5 },
  { symbol: 'BTC/USDC', rawSymbol: 'BTCUSDC', baseAsset: 'BTC', quoteAsset: 'USDC', name: 'Bitcoin / USDC', initialPrice: 59000, tags: ['PoW', 'USDC'], category: 'Layer 1', tickSize: 0.01, stepSize: 0.00001, leverageMax: 10 },
  { symbol: 'ETH/BTC', rawSymbol: 'ETHBTC', baseAsset: 'ETH', quoteAsset: 'BTC', name: 'Ethereum / BTC', initialPrice: 0.031, tags: ['Layer 1', 'BTC Pair'], category: 'Layer 1', tickSize: 0.00001, stepSize: 0.001, leverageMax: 5 },
];

export const DEFAULT_EXCHANGE_NEWS: NewsItem[] = [
  {
    id: 'news-1',
    title: 'BTC & ETH Spot Order Book Depth Feeds Live Global Liquidity Across 24 Pairs',
    source: 'CryptoX Markets',
    category: 'Markets',
    publishedAt: 'Live',
    summary: 'Real-time market data, candlesticks, and depth snapshots synchronized directly with live global order flow.',
  },
  {
    id: 'news-2',
    title: 'Multi-Chain On-Chain Deposits Now Live for Ethereum, BSC, Arbitrum & Bitcoin',
    source: 'CryptoX Custody',
    category: 'Infrastructure',
    publishedAt: 'Updated',
    summary: 'Deposit directly from MetaMask or any wallet and verify transaction hashes directly against public mainnet nodes.',
  },
  {
    id: 'news-3',
    title: 'KYC Tier Verification & 2FA Whitelist Hardening Active for All Accounts',
    source: 'CryptoX Security',
    category: 'Compliance',
    publishedAt: 'Security',
    summary: 'Complete Identity Verification in Account Settings to unlock full withdrawals, Margin leverage, and API keys.',
  },
];

const CONFIG_BY_RAW = new Map(DIRECT_PAIR_CONFIGS.map((c) => [c.rawSymbol, c]));

const BINANCE_REST_BASES = [
  'https://data-api.binance.vision',
  'https://api.binance.com',
];

const VALID_INTERVALS = new Set(['1m', '5m', '15m', '1h', '4h', '1d', '1w']);

export function roundToTick(val: number, tickSize: number): number {
  const inv = Math.round(1 / tickSize);
  return Math.round(val * inv) / inv;
}

export function buildSeedTickers(): MarketTicker[] {
  return DIRECT_PAIR_CONFIGS.map((cfg) => ({
    symbol: cfg.symbol,
    rawSymbol: cfg.rawSymbol,
    baseAsset: cfg.baseAsset,
    quoteAsset: cfg.quoteAsset,
    name: cfg.name,
    price: cfg.initialPrice,
    open24h: cfg.initialPrice,
    change24h: 0,
    changePercent24h: 0,
    high24h: cfg.initialPrice,
    low24h: cfg.initialPrice,
    volume24h: 0,
    quoteVolume24h: 0,
    tags: cfg.tags,
    category: cfg.category,
    isNew: cfg.isNew,
    tickSize: cfg.tickSize,
    stepSize: cfg.stepSize,
    leverageMax: cfg.leverageMax,
  }));
}

async function fetchWithBinanceFallback(pathAndQuery: string): Promise<Response> {
  let lastErr: unknown;
  for (const base of BINANCE_REST_BASES) {
    try {
      const res = await fetch(`${base}${pathAndQuery}`);
      if (res.ok) return res;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Market feed request failed');
}

export async function fetchDirectTickers(): Promise<MarketTicker[]> {
  const baseList = buildSeedTickers();
  const byRaw = new Map(baseList.map((t) => [t.rawSymbol, t]));
  const symbolsParam = encodeURIComponent(JSON.stringify(DIRECT_PAIR_CONFIGS.map((c) => c.rawSymbol)));

  try {
    const res = await fetchWithBinanceFallback(`/api/v3/ticker/24hr?symbols=${symbolsParam}`);
    const data = (await res.json()) as Array<{
      symbol: string;
      lastPrice: string;
      openPrice: string;
      highPrice: string;
      lowPrice: string;
      volume: string;
      quoteVolume: string;
      priceChangePercent: string;
    }>;
    if (Array.isArray(data)) {
      for (const ext of data) {
        const t = byRaw.get(ext.symbol);
        if (!t) continue;
        const p = parseFloat(ext.lastPrice);
        const o = parseFloat(ext.openPrice);
        if (!Number.isFinite(p) || p <= 0) continue;
        t.price = roundToTick(p, t.tickSize);
        t.open24h = Number.isFinite(o) && o > 0 ? roundToTick(o, t.tickSize) : t.open24h;
        t.high24h = roundToTick(parseFloat(ext.highPrice) || p, t.tickSize);
        t.low24h = roundToTick(parseFloat(ext.lowPrice) || p, t.tickSize);
        t.volume24h = parseFloat(ext.volume) || 0;
        t.quoteVolume24h = parseFloat(ext.quoteVolume) || 0;
        t.change24h = roundToTick(t.price - t.open24h, t.tickSize);
        t.changePercent24h = Number((parseFloat(ext.priceChangePercent) || 0).toFixed(2));
      }
    }
  } catch {
    // keep baseline list if offline
  }
  return Array.from(byRaw.values());
}

export function buildOrderBookSnapshot(
  rawSymbol: string,
  bidsRaw: Array<[string, string]>,
  asksRaw: Array<[string, string]>,
  updateId = Date.now()
): OrderBookSnapshot {
  const cfg = CONFIG_BY_RAW.get(rawSymbol) || DIRECT_PAIR_CONFIGS[0];
  let bidCum = 0;
  const bids: OrderBookLevel[] = bidsRaw.slice(0, 20).map(([p, q]) => {
    const price = roundToTick(parseFloat(p), cfg.tickSize);
    const amount = parseFloat(q);
    bidCum += amount;
    return { price, amount, total: Number(bidCum.toFixed(4)) };
  });

  let askCum = 0;
  const asks: OrderBookLevel[] = asksRaw.slice(0, 20).map(([p, q]) => {
    const price = roundToTick(parseFloat(p), cfg.tickSize);
    const amount = parseFloat(q);
    askCum += amount;
    return { price, amount, total: Number(askCum.toFixed(4)) };
  });

  const bestAsk = asks[0]?.price ?? 0;
  const bestBid = bids[0]?.price ?? 0;
  const mid = bestAsk > 0 ? bestAsk : bestBid || 1;
  const spread = bestAsk > 0 && bestBid > 0 ? Math.max(0, roundToTick(bestAsk - bestBid, cfg.tickSize)) : 0;
  const spreadPercent = mid > 0 ? Number(((spread / mid) * 100).toFixed(4)) : 0;

  return {
    symbol: cfg.symbol,
    lastUpdateId: updateId,
    bids,
    asks,
    spread,
    spreadPercent,
  };
}

export async function fetchDirectPairSnapshot(
  symbolOrRaw: string,
  interval: string
): Promise<{
  depth: OrderBookSnapshot | null;
  trades: MarketTrade[];
  candles: CandleBar[];
}> {
  const rawSym = symbolOrRaw.replace('/', '').toUpperCase().trim();
  const cfg = CONFIG_BY_RAW.get(rawSym) || DIRECT_PAIR_CONFIGS[0];
  const validInterval = VALID_INTERVALS.has(interval) ? interval : '1h';

  const [depthRes, tradesRes, klinesRes] = await Promise.all([
    fetchWithBinanceFallback(`/api/v3/depth?symbol=${cfg.rawSymbol}&limit=20`).catch(() => null),
    fetchWithBinanceFallback(`/api/v3/trades?symbol=${cfg.rawSymbol}&limit=40`).catch(() => null),
    fetchWithBinanceFallback(
      `/api/v3/klines?symbol=${cfg.rawSymbol}&interval=${validInterval}&limit=240`
    ).catch(() => null),
  ]);

  let depth: OrderBookSnapshot | null = null;
  if (depthRes?.ok) {
    const d = (await depthRes.json()) as {
      lastUpdateId?: number;
      bids?: Array<[string, string]>;
      asks?: Array<[string, string]>;
    };
    if (Array.isArray(d.bids) && Array.isArray(d.asks)) {
      depth = buildOrderBookSnapshot(cfg.rawSymbol, d.bids, d.asks, d.lastUpdateId || Date.now());
    }
  }

  let trades: MarketTrade[] = [];
  if (tradesRes?.ok) {
    const trs = (await tradesRes.json()) as Array<{
      id: number;
      price: string;
      qty: string;
      time: number;
      isBuyerMaker: boolean;
    }>;
    if (Array.isArray(trs)) {
      trades = trs
        .slice()
        .reverse()
        .map((tr) => ({
          id: `live_${cfg.rawSymbol}_${tr.id}`,
          symbol: cfg.symbol,
          price: roundToTick(parseFloat(tr.price), cfg.tickSize),
          amount: parseFloat(tr.qty),
          time: tr.time,
          isBuyerMaker: tr.isBuyerMaker,
        }));
    }
  }

  let candles: CandleBar[] = [];
  if (klinesRes?.ok) {
    const kl = (await klinesRes.json()) as Array<
      [number, string, string, string, string, string, ...unknown[]]
    >;
    if (Array.isArray(kl)) {
      candles = kl.map((c) => ({
        time: Math.floor(c[0] / 1000),
        open: parseFloat(c[1]),
        high: parseFloat(c[2]),
        low: parseFloat(c[3]),
        close: parseFloat(c[4]),
        volume: parseFloat(c[5]),
      }));
    }
  }

  return { depth, trades, candles };
}

export function applyMiniTickerUpdates(
  prev: MarketTicker[],
  items: Array<{
    s: string;
    c: string;
    o: string;
    h: string;
    l: string;
    v: string;
    q: string;
  }>
): MarketTicker[] {
  const incoming = new Map(items.map((it) => [it.s, it]));
  let changed = false;
  const next = prev.map((t) => {
    const item = incoming.get(t.rawSymbol);
    if (!item) return t;
    const c = parseFloat(item.c);
    const o = parseFloat(item.o);
    if (!Number.isFinite(c) || c <= 0) return t;
    changed = true;
    const price = roundToTick(c, t.tickSize);
    const open24h = Number.isFinite(o) && o > 0 ? roundToTick(o, t.tickSize) : t.open24h;
    return {
      ...t,
      price,
      open24h,
      high24h: roundToTick(parseFloat(item.h) || c, t.tickSize),
      low24h: roundToTick(parseFloat(item.l) || c, t.tickSize),
      volume24h: parseFloat(item.v) || t.volume24h,
      quoteVolume24h: parseFloat(item.q) || t.quoteVolume24h,
      change24h: roundToTick(price - open24h, t.tickSize),
      changePercent24h: open24h > 0 ? Number((((price - open24h) / open24h) * 100).toFixed(2)) : 0,
    };
  });
  return changed ? next : prev;
}

export function getPairConfigByRaw(rawSymbol: string): PairConfig {
  return CONFIG_BY_RAW.get(rawSymbol.replace('/', '').toUpperCase().trim()) || DIRECT_PAIR_CONFIGS[0];
}
