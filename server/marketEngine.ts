import WebSocket from 'ws';

export interface ServerTicker {
  symbol: string;
  rawSymbol: string;
  baseAsset: string;
  quoteAsset: string;
  name: string;
  price: number;
  open24h: number;
  change24h: number;
  changePercent24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  quoteVolume24h: number;
  tags: string[];
  category: 'Layer 1' | 'DeFi' | 'Layer 2' | 'Meme' | 'Payments' | 'Exchange';
  isNew?: boolean;
  tickSize: number;
  stepSize: number;
  leverageMax: number;
}

export interface ServerOrderBookLevel {
  price: number;
  amount: number;
  total: number;
}

export interface ServerOrderBookSnapshot {
  symbol: string;
  lastUpdateId: number;
  bids: ServerOrderBookLevel[];
  asks: ServerOrderBookLevel[];
  spread: number;
  spreadPercent: number;
}

export interface ServerMarketTrade {
  id: string;
  symbol: string;
  price: number;
  amount: number;
  time: number;
  isBuyerMaker: boolean;
}

export interface ServerCandleBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ServerNewsItem {
  id: string;
  title: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
}

interface PairConfig {
  symbol: string;
  rawSymbol: string;
  baseAsset: string;
  quoteAsset: string;
  name: string;
  initialPrice: number;
  tags: string[];
  category: ServerTicker['category'];
  isNew?: boolean;
  tickSize: number;
  stepSize: number;
  leverageMax: number;
}

const PAIR_CONFIGS: PairConfig[] = [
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

const INTERVAL_SECONDS: Record<string, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '4h': 14400,
  '1d': 86400,
  '1w': 604800,
};

function roundToTick(val: number, tickSize: number): number {
  const inv = Math.round(1 / tickSize);
  return Math.round(val * inv) / inv;
}

class LiveMarketEngine {
  private tickers = new Map<string, ServerTicker>();
  private orderBooks = new Map<string, ServerOrderBookSnapshot>();
  private tradesMap = new Map<string, ServerMarketTrade[]>();
  private klinesCache = new Map<string, ServerCandleBar[]>();
  private binanceWs: WebSocket | null = null;
  private activeDetailWs: WebSocket | null = null;
  private currentDetailStreamKey = '';
  private updateSeq = 100000;
  private tradeSeq = 1;
  private onLiveBroadcast: ((event: { symbol?: string; interval?: string; trade?: ServerMarketTrade; kline?: ServerCandleBar }) => void) | null = null;

  constructor() {
    for (const cfg of PAIR_CONFIGS) {
      this.tickers.set(cfg.rawSymbol, {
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
      });
    }

    // Hydrate real live market data immediately
    void this.syncAllTickersFromBinance();
    this.connectAllTickersStream();
    void this.prefetchPairData('BTCUSDT', '1h');
  }

  public setBroadcastHook(
    fn: (event: { symbol?: string; interval?: string; trade?: ServerMarketTrade; kline?: ServerCandleBar }) => void
  ) {
    this.onLiveBroadcast = fn;
  }

  public normalizeSymbol(input: string): string {
    return input.replace('/', '').toUpperCase().trim();
  }

  private connectAllTickersStream() {
    try {
      const ws = new WebSocket('wss://stream.binance.com:9443/ws/!miniTicker@arr');
      this.binanceWs = ws;

      ws.on('message', (raw) => {
        try {
          const items = JSON.parse(raw.toString()) as Array<{
            s: string;
            c: string;
            o: string;
            h: string;
            l: string;
            v: string;
            q: string;
          }>;
          if (!Array.isArray(items)) return;

          let updated = false;
          for (const item of items) {
            const t = this.tickers.get(item.s);
            if (!t) continue;
            const c = parseFloat(item.c);
            const o = parseFloat(item.o);
            if (!Number.isFinite(c) || c <= 0) continue;
            t.price = roundToTick(c, t.tickSize);
            t.open24h = Number.isFinite(o) && o > 0 ? roundToTick(o, t.tickSize) : t.open24h;
            t.high24h = roundToTick(parseFloat(item.h) || c, t.tickSize);
            t.low24h = roundToTick(parseFloat(item.l) || c, t.tickSize);
            t.volume24h = parseFloat(item.v) || t.volume24h;
            t.quoteVolume24h = parseFloat(item.q) || t.quoteVolume24h;
            t.change24h = roundToTick(t.price - t.open24h, t.tickSize);
            t.changePercent24h =
              t.open24h > 0 ? Number((((t.price - t.open24h) / t.open24h) * 100).toFixed(2)) : 0;
            updated = true;
          }
          if (updated) {
            this.onLiveBroadcast?.({});
          }
        } catch {
          // ignore malformed ticker frames
        }
      });

      ws.on('close', () => {
        setTimeout(() => this.connectAllTickersStream(), 2000);
      });
      ws.on('error', () => {
        // handled by close
      });
    } catch {
      setTimeout(() => this.connectAllTickersStream(), 3000);
    }
  }

  public watchActivePairStream(symbol: string, interval: string) {
    const rawSym = this.normalizeSymbol(symbol);
    const streamKey = `${rawSym}_${interval}`;
    if (this.currentDetailStreamKey === streamKey && this.activeDetailWs?.readyState === WebSocket.OPEN) {
      return;
    }
    this.currentDetailStreamKey = streamKey;
    if (this.activeDetailWs) {
      try {
        this.activeDetailWs.close();
      } catch {
        // ignore
      }
      this.activeDetailWs = null;
    }

    void this.prefetchPairData(rawSym, interval);

    const lower = rawSym.toLowerCase();
    const validInterval = INTERVAL_SECONDS[interval] ? interval : '1h';
    const url = `wss://stream.binance.com:9443/stream?streams=${lower}@depth20@500ms/${lower}@trade/${lower}@kline_${validInterval}`;

    try {
      const ws = new WebSocket(url);
      this.activeDetailWs = ws;

      ws.on('message', (raw) => {
        try {
          const packet = JSON.parse(raw.toString()) as {
            stream: string;
            data: Record<string, unknown>;
          };
          if (!packet?.stream || !packet?.data) return;

          const ticker = this.tickers.get(rawSym);
          if (!ticker) return;

          if (packet.stream.includes('@depth20')) {
            const bidsRaw = (packet.data.bids as Array<[string, string]>) || [];
            const asksRaw = (packet.data.asks as Array<[string, string]>) || [];
            this.applyLiveDepth(rawSym, ticker, bidsRaw, asksRaw);
            this.onLiveBroadcast?.({ symbol: rawSym });
          } else if (packet.stream.includes('@trade')) {
            const px = parseFloat(String(packet.data.p || '0'));
            const qty = parseFloat(String(packet.data.q || '0'));
            const time = Number(packet.data.T || Date.now());
            const isBuyerMaker = Boolean(packet.data.m);
            if (px > 0 && qty > 0) {
              const tr: ServerMarketTrade = {
                id: `live_${rawSym}_${packet.data.t || this.tradeSeq++}`,
                symbol: ticker.symbol,
                price: roundToTick(px, ticker.tickSize),
                amount: qty,
                time,
                isBuyerMaker,
              };
              const list = this.tradesMap.get(rawSym) || [];
              list.unshift(tr);
              if (list.length > 50) list.pop();
              this.tradesMap.set(rawSym, list);
              ticker.price = tr.price;
              this.onLiveBroadcast?.({ symbol: rawSym, trade: tr });
            }
          } else if (packet.stream.includes('@kline_')) {
            const k = packet.data.k as {
              t: number;
              o: string;
              h: string;
              l: string;
              c: string;
              v: string;
            };
            if (k) {
              const bar: ServerCandleBar = {
                time: Math.floor(k.t / 1000),
                open: parseFloat(k.o),
                high: parseFloat(k.h),
                low: parseFloat(k.l),
                close: parseFloat(k.c),
                volume: parseFloat(k.v),
              };
              const cacheKey = `${rawSym}_${validInterval}`;
              const bars = this.klinesCache.get(cacheKey) || [];
              if (bars.length > 0) {
                const last = bars[bars.length - 1];
                if (last.time === bar.time) {
                  bars[bars.length - 1] = bar;
                } else if (bar.time > last.time) {
                  bars.push(bar);
                  if (bars.length > 300) bars.shift();
                }
                this.klinesCache.set(cacheKey, bars);
              }
              this.onLiveBroadcast?.({ symbol: rawSym, interval: validInterval, kline: bar });
            }
          }
        } catch {
          // ignore malformed stream payload
        }
      });

      ws.on('error', () => {});
    } catch {
      // fallback handled by REST polling
    }
  }

  private applyLiveDepth(
    rawSym: string,
    ticker: ServerTicker,
    bidsRaw: Array<[string, string]>,
    asksRaw: Array<[string, string]>
  ) {
    let bidCum = 0;
    const bids: ServerOrderBookLevel[] = bidsRaw.slice(0, 20).map(([p, q]) => {
      const price = roundToTick(parseFloat(p), ticker.tickSize);
      const amount = parseFloat(q);
      bidCum += amount;
      return { price, amount, total: Number(bidCum.toFixed(4)) };
    });

    let askCum = 0;
    const asks: ServerOrderBookLevel[] = asksRaw.slice(0, 20).map(([p, q]) => {
      const price = roundToTick(parseFloat(p), ticker.tickSize);
      const amount = parseFloat(q);
      askCum += amount;
      return { price, amount, total: Number(askCum.toFixed(4)) };
    });

    const bestAsk = asks[0]?.price ?? ticker.price;
    const bestBid = bids[0]?.price ?? ticker.price;
    const spread = Math.max(0, roundToTick(bestAsk - bestBid, ticker.tickSize));
    const spreadPercent = ticker.price > 0 ? Number(((spread / ticker.price) * 100).toFixed(4)) : 0;

    this.orderBooks.set(rawSym, {
      symbol: ticker.symbol,
      lastUpdateId: ++this.updateSeq,
      bids,
      asks,
      spread,
      spreadPercent,
    });
  }

  public async syncAllTickersFromBinance(): Promise<void> {
    try {
      const symbolsParam = encodeURIComponent(JSON.stringify(PAIR_CONFIGS.map((c) => c.rawSymbol)));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return;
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
      if (!Array.isArray(data)) return;
      for (const ext of data) {
        const t = this.tickers.get(ext.symbol);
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
    } catch {
      // keep existing live values
    }
  }

  public async prefetchPairData(symbol: string, interval = '1h'): Promise<void> {
    const rawSym = this.normalizeSymbol(symbol);
    const ticker = this.tickers.get(rawSym);
    if (!ticker) return;
    const validInterval = INTERVAL_SECONDS[interval] ? interval : '1h';

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const [depthRes, tradesRes, klinesRes] = await Promise.all([
        fetch(`https://api.binance.com/api/v3/depth?symbol=${rawSym}&limit=20`, { signal: controller.signal }),
        fetch(`https://api.binance.com/api/v3/trades?symbol=${rawSym}&limit=40`, { signal: controller.signal }),
        fetch(`https://api.binance.com/api/v3/klines?symbol=${rawSym}&interval=${validInterval}&limit=240`, {
          signal: controller.signal,
        }),
      ]);
      clearTimeout(timer);

      if (depthRes.ok) {
        const d = (await depthRes.json()) as {
          bids: Array<[string, string]>;
          asks: Array<[string, string]>;
        };
        if (Array.isArray(d.bids) && Array.isArray(d.asks)) {
          this.applyLiveDepth(rawSym, ticker, d.bids, d.asks);
        }
      }

      if (tradesRes.ok) {
        const trs = (await tradesRes.json()) as Array<{
          id: number;
          price: string;
          qty: string;
          time: number;
          isBuyerMaker: boolean;
        }>;
        if (Array.isArray(trs)) {
          const formatted: ServerMarketTrade[] = trs
            .slice()
            .reverse()
            .map((tr) => ({
              id: `live_${rawSym}_${tr.id}`,
              symbol: ticker.symbol,
              price: roundToTick(parseFloat(tr.price), ticker.tickSize),
              amount: parseFloat(tr.qty),
              time: tr.time,
              isBuyerMaker: tr.isBuyerMaker,
            }));
          this.tradesMap.set(rawSym, formatted);
        }
      }

      if (klinesRes.ok) {
        const kl = (await klinesRes.json()) as Array<
          [number, string, string, string, string, string, ...unknown[]]
        >;
        if (Array.isArray(kl)) {
          const bars: ServerCandleBar[] = kl.map((c) => ({
            time: Math.floor(c[0] / 1000),
            open: parseFloat(c[1]),
            high: parseFloat(c[2]),
            low: parseFloat(c[3]),
            close: parseFloat(c[4]),
            volume: parseFloat(c[5]),
          }));
          this.klinesCache.set(`${rawSym}_${validInterval}`, bars);
        }
      }
    } catch {
      // resilient fallback if rate-limited
    }
  }

  public getAllTickers(): ServerTicker[] {
    return Array.from(this.tickers.values());
  }

  public getTicker(symbol: string): ServerTicker | undefined {
    return this.tickers.get(this.normalizeSymbol(symbol));
  }

  public getOrderBook(symbol: string): ServerOrderBookSnapshot | undefined {
    return this.orderBooks.get(this.normalizeSymbol(symbol));
  }

  public getTrades(symbol: string): ServerMarketTrade[] {
    return this.tradesMap.get(this.normalizeSymbol(symbol)) ?? [];
  }

  public async getKlinesAsync(symbol: string, interval: string, limit = 240): Promise<ServerCandleBar[]> {
    const rawSym = this.normalizeSymbol(symbol);
    const validInterval = INTERVAL_SECONDS[interval] ? interval : '1h';
    const key = `${rawSym}_${validInterval}`;
    if (!this.klinesCache.has(key)) {
      await this.prefetchPairData(rawSym, validInterval);
    }
    const bars = this.klinesCache.get(key) ?? [];
    return bars.slice(-Math.min(limit, 300));
  }

  public getKlinesCached(symbol: string, interval: string, limit = 240): ServerCandleBar[] {
    const rawSym = this.normalizeSymbol(symbol);
    const validInterval = INTERVAL_SECONDS[interval] ? interval : '1h';
    const bars = this.klinesCache.get(`${rawSym}_${validInterval}`) ?? [];
    return bars.slice(-Math.min(limit, 300));
  }

  public matchOrder(params: {
    symbol: string;
    side: 'BUY' | 'SELL';
    type: 'LIMIT' | 'MARKET' | 'STOP_LIMIT';
    price: number;
    stopPrice?: number;
    amount: number;
    tradeMode: 'spot' | 'cross' | 'isolated';
  }): {
    status: 'FILLED' | 'OPEN';
    avgPrice: number;
    filledAmount: number;
    total: number;
    fee: number;
    feeAsset: string;
    role: 'MAKER' | 'TAKER';
  } {
    const rawSym = this.normalizeSymbol(params.symbol);
    const ticker = this.tickers.get(rawSym);
    if (!ticker) throw new Error(`Unsupported trading pair: ${params.symbol}`);

    const ob = this.orderBooks.get(rawSym);
    const bestAsk = ob?.asks[0]?.price ?? ticker.price;
    const bestBid = ob?.bids[0]?.price ?? ticker.price;
    const feeRate = params.tradeMode === 'spot' ? 0.001 : 0.0008;

    const isMarketableLimit =
      params.type === 'LIMIT' &&
      ((params.side === 'BUY' && params.price >= bestAsk) ||
        (params.side === 'SELL' && params.price <= bestBid));

    if (params.type === 'MARKET' || isMarketableLimit) {
      const levels = params.side === 'BUY' ? ob?.asks || [] : ob?.bids || [];
      let remaining = params.amount;
      let cost = 0;

      for (const lvl of levels) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, lvl.amount);
        cost += take * lvl.price;
        remaining -= take;
      }
      if (remaining > 0) {
        cost += remaining * ticker.price;
      }

      const avgPrice = roundToTick(cost / params.amount, ticker.tickSize);
      const total = Number((avgPrice * params.amount).toFixed(6));
      const feeAsset = params.side === 'BUY' ? ticker.baseAsset : ticker.quoteAsset;
      const fee =
        params.side === 'BUY'
          ? Number((params.amount * feeRate).toFixed(8))
          : Number((total * feeRate).toFixed(6));

      return {
        status: 'FILLED',
        avgPrice,
        filledAmount: params.amount,
        total,
        fee,
        feeAsset,
        role: 'TAKER',
      };
    }

    return {
      status: 'OPEN',
      avgPrice: params.price,
      filledAmount: 0,
      total: Number((params.price * params.amount).toFixed(6)),
      fee: 0,
      feeAsset: params.side === 'BUY' ? ticker.baseAsset : ticker.quoteAsset,
      role: 'MAKER',
    };
  }

  public getNews(): ServerNewsItem[] {
    return [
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
  }
}

export const marketEngine = new LiveMarketEngine();
