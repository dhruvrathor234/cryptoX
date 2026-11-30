import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatFirebaseAuthError,
  handleFirestoreError,
  OperationType,
  registerWithEmail,
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  applyMiniTickerUpdates,
  buildOrderBookSnapshot,
  DEFAULT_EXCHANGE_NEWS,
  fetchDirectPairSnapshot,
  fetchDirectTickers,
  getPairConfigByRaw,
  roundToTick,
} from '../lib/directMarketFeed';
import type {
  ApiKeyRecord,
  CandleBar,
  CustodyConfig,
  ExecutedTrade,
  KycDocumentType,
  KycSubmission,
  MarketTicker,
  MarketTrade,
  NewsItem,
  OnChainVerifyResult,
  OrderBookSnapshot,
  OrderSide,
  OrderType,
  PriceAlertItem,
  SecuritySettings,
  TradeMode,
  TradeOrder,
  TransferRecord,
  UserProfile,
  WalletBalance,
  WithdrawalRequest,
} from '../types/exchange';

export type ExchangeRoute =
  | '/'
  | '/markets'
  | '/trade'
  | '/buy-crypto'
  | '/convert'
  | '/swap'
  | '/futures'
  | '/earn'
  | '/square'
  | '/dashboard'
  | '/assets/overview'
  | '/assets/spot'
  | '/assets/margin'
  | '/assets/funding'
  | '/assets/deposit'
  | '/assets/withdraw'
  | '/orders/assets'
  | '/orders/spot'
  | '/orders/margin'
  | '/orders/convert'
  | '/account/identification'
  | '/account/security'
  | '/account/api'
  | '/account/custody';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface PlaceOrderInput {
  symbol: string;
  tradeMode: TradeMode;
  side: OrderSide;
  type: OrderType;
  price: number;
  stopPrice?: number;
  amount: number;
  leverage: number;
}

interface ExchangeContextValue {
  route: ExchangeRoute;
  navigate: (to: ExchangeRoute, opts?: { pair?: string; mode?: TradeMode }) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activePair: string;
  setActivePair: (symbol: string) => void;
  activeTradeMode: TradeMode;
  setActiveTradeMode: (mode: TradeMode) => void;
  chartInterval: string;
  setChartInterval: (interval: string) => void;
  favorites: string[];
  toggleFavorite: (symbol: string) => void;

  // Live Market Stream
  tickers: MarketTicker[];
  activeTicker: MarketTicker | undefined;
  orderBook: OrderBookSnapshot | null;
  marketTrades: MarketTrade[];
  candles: CandleBar[];
  news: NewsItem[];
  wsConnected: boolean;
  clickedPrice: number | null;
  setClickedPrice: (p: number | null) => void;

  // Auth & User State
  firebaseUser: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  custodyConfig: CustodyConfig;
  userProfile: UserProfile | null;
  kycProfile: KycSubmission | null;
  wallets: WalletBalance[];
  orders: TradeOrder[];
  userTrades: ExecutedTrade[];
  transfers: TransferRecord[];
  withdrawalRequests: WithdrawalRequest[];
  securitySettings: SecuritySettings | null;
  apiKeys: ApiKeyRecord[];
  totalEquityUsd: number;
  spotEquityUsd: number;
  marginEquityUsd: number;
  marginDebtUsd: number;
  marginLevel: number;
  fundingEquityUsd: number;

  // Auth Actions
  login: () => Promise<void>;
  loginWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; code?: string; needsVerification?: boolean }>;
  registerWithEmailAccount: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; code?: string; needsVerification?: boolean }>;
  resetPasswordForEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerification: () => Promise<boolean>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;

  // Live Price Alerts
  priceAlerts: PriceAlertItem[];
  addPriceAlert: (symbol: string, condition: 'ABOVE' | 'BELOW', targetPrice: number) => void;
  removePriceAlert: (id: string) => void;
  togglePriceAlert: (id: string) => void;

  // Trading & Wallet Actions
  placeOrder: (input: PlaceOrderInput) => Promise<boolean>;
  cancelOrder: (order: TradeOrder) => Promise<void>;
  cancelAllOrders: () => Promise<void>;
  transferFunds: (params: {
    asset: string;
    amount: number;
    fromAccount: 'Spot' | 'Funding' | 'Cross Margin';
    toAccount: 'Spot' | 'Funding' | 'Cross Margin';
  }) => Promise<boolean>;
  verifyAndCreditDeposit: (params: {
    asset: string;
    network: string;
    txHash: string;
  }) => Promise<OnChainVerifyResult | null>;
  saveCustodyConfig: (evmAddress: string, btcAddress: string) => Promise<boolean>;
  withdrawCrypto: (params: {
    asset: string;
    amount: number;
    network: string;
    address: string;
    fee: number;
    twoFaCode?: string;
  }) => Promise<boolean>;
  completeWithdrawalRequest: (
    req: WithdrawalRequest,
    payoutTxHash: string,
    adminNote?: string
  ) => Promise<boolean>;
  rejectWithdrawalRequest: (req: WithdrawalRequest, reason: string) => Promise<boolean>;
  convertCrypto: (params: {
    fromAsset: string;
    toAsset: string;
    fromAmount: number;
    toAmount: number;
  }) => Promise<boolean>;
  recordDexSwap: (params: {
    network: 'BSC' | 'ARB' | 'ETH';
    srcAsset: string;
    destAsset: string;
    srcAmount: number;
    destAmount: number;
    walletAddress: string;
    txHash: string;
    routeLabel: string;
    feeAmount: number;
  }) => Promise<void>;
  marginBorrow: (asset: string, amount: number) => Promise<boolean>;
  marginRepay: (asset: string, amount: number) => Promise<boolean>;
  updateSecurity: (patch: Partial<SecuritySettings>) => Promise<void>;
  createApiKey: (label: string, permissions: string[], ipRestriction: string) => Promise<string | null>;
  revokeApiKey: (keyId: string) => Promise<void>;
  deleteApiKey: (keyId: string) => Promise<void>;
  submitKyc: (params: {
    fullName: string;
    dateOfBirth: string;
    nationality: string;
    country: string;
    documentType: KycDocumentType;
    documentNumber: string;
    addressLine: string;
    city: string;
    postalCode: string;
    tier: 'Verified' | 'Verified Plus';
  }) => Promise<boolean>;

  // Search Modal & Toasts
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastNotice[];
  pushToast: (t: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ExchangeContext = createContext<ExchangeContextValue | null>(null);

const DEFAULT_FAVORITES = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT'];

function generateCryptoxUid(uid: string): string {
  let num = 582014910;
  for (let i = 0; i < uid.length; i++) {
    num = (num * 31 + uid.charCodeAt(i)) % 899999999;
  }
  return String(100000000 + Math.abs(num));
}

function getAssetUsdPrice(asset: string, tickers: MarketTicker[]): number {
  if (asset === 'USDT' || asset === 'USDC' || asset === 'FDUSD') return 1;
  const usdtPair = tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT');
  if (usdtPair) return usdtPair.price;
  return 0;
}

export const ExchangeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<ExchangeRoute>(() => {
    const p = window.location.pathname;
    if (p.startsWith('/trade')) return '/trade';
    const valid: ExchangeRoute[] = [
      '/',
      '/markets',
      '/trade',
      '/buy-crypto',
      '/convert',
      '/swap',
      '/futures',
      '/earn',
      '/square',
      '/dashboard',
      '/assets/overview',
      '/assets/spot',
      '/assets/margin',
      '/assets/funding',
      '/assets/deposit',
      '/assets/withdraw',
      '/orders/assets',
      '/orders/spot',
      '/orders/margin',
      '/orders/convert',
      '/account/identification',
      '/account/security',
      '/account/api',
      '/account/custody',
    ];
    return valid.includes(p as ExchangeRoute) ? (p as ExchangeRoute) : '/';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('cryptox_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activePair, setActivePair] = useState<string>('BTC/USDT');
  const [activeTradeMode, setActiveTradeMode] = useState<TradeMode>('spot');
  const [chartInterval, setChartInterval] = useState<string>('1h');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('cryptox_favs');
      return raw ? (JSON.parse(raw) as string[]) : DEFAULT_FAVORITES;
    } catch {
      return DEFAULT_FAVORITES;
    }
  });

  const [tickers, setTickers] = useState<MarketTicker[]>([]);
  const [orderBook, setOrderBook] = useState<OrderBookSnapshot | null>(null);
  const [marketTrades, setMarketTrades] = useState<MarketTrade[]>([]);
  const [candles, setCandles] = useState<CandleBar[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [clickedPrice, setClickedPrice] = useState<number | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [custodyConfig, setCustodyConfig] = useState<CustodyConfig>({
    evmAddress: '',
    btcAddress: '',
    source: 'unconfigured',
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [kycProfile, setKycProfile] = useState<KycSubmission | null>(null);
  const [wallets, setWallets] = useState<WalletBalance[]>([]);
  const [orders, setOrders] = useState<TradeOrder[]>([]);
  const [userTrades, setUserTrades] = useState<ExecutedTrade[]>([]);
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertItem[]>([]);
  const priceAlertsRef = useRef<PriceAlertItem[]>([]);
  priceAlertsRef.current = priceAlerts;

  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [directFeedActive, setDirectFeedActive] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const directTickerWsRef = useRef<WebSocket | null>(null);
  const directDetailWsRef = useRef<WebSocket | null>(null);
  const activePairRef = useRef(activePair);
  activePairRef.current = activePair;
  const chartIntervalRef = useRef(chartInterval);
  chartIntervalRef.current = chartInterval;

  const pushToast = useCallback((t: Omit<ToastNotice, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme sync with <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.className =
        'bg-[#080C14] text-[#E2E8F0] antialiased selection:bg-[#22D3EE]/30 selection:text-[#22D3EE]';
    } else {
      root.classList.remove('dark');
      document.body.className =
        'bg-[#F8FAFC] text-slate-900 antialiased selection:bg-[#22D3EE]/30 selection:text-slate-900';
    }
    try {
      localStorage.setItem('cryptox_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleFavorite = useCallback((symbol: string) => {
    setFavorites((prev) => {
      const next = prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol];
      try {
        localStorage.setItem('cryptox_favs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const navigate = useCallback(
    (to: ExchangeRoute, opts?: { pair?: string; mode?: TradeMode }) => {
      if (opts?.pair) setActivePair(opts.pair);
      if (opts?.mode) setActiveTradeMode(opts.mode);
      setRoute(to);
      try {
        const url =
          to === '/trade'
            ? `/trade/${(opts?.pair || activePair).replace('/', '_')}?type=${opts?.mode || activeTradeMode}`
            : to;
        window.history.pushState({}, '', url);
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [activePair, activeTradeMode]
  );

  useEffect(() => {
    const onPop = () => {
      const p = window.location.pathname;
      if (p.startsWith('/trade')) {
        setRoute('/trade');
      } else {
        setRoute((p as ExchangeRoute) || '/');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncCustodyFromServer = useCallback(async (user: User | null) => {
    try {
      const headers: Record<string, string> = {};
      if (user) {
        const token = await user.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/custody', { headers });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
      const data = (await res.json()) as CustodyConfig;
      setCustodyConfig((prev) => ({
        ...prev,
        evmAddress: data.evmAddress || '',
        btcAddress: data.btcAddress || '',
        source: data.source || 'unconfigured',
      }));
    } catch {
      // ignore transient custody fetch error
    }
  }, []);

  // Initial REST seed + News + Custody Wallets + Firestore online check
  useEffect(() => {
    void testFirestoreConnection();
    void syncCustodyFromServer(null);

    fetch('/api/markets')
      .then(async (r) => {
        if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Local markets API unavailable');
        }
        return (await r.json()) as { tickers?: MarketTicker[] };
      })
      .then((d) => {
        if (Array.isArray(d.tickers) && d.tickers.length > 0) {
          setTickers(d.tickers);
        } else {
          throw new Error('Empty tickers');
        }
      })
      .catch(async () => {
        setDirectFeedActive(true);
        const direct = await fetchDirectTickers();
        if (direct.length > 0) setTickers(direct);
      });

    fetch('/api/news')
      .then(async (r) => {
        if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Local news API unavailable');
        }
        return (await r.json()) as { news?: NewsItem[] };
      })
      .then((d) => {
        if (Array.isArray(d.news) && d.news.length > 0) {
          setNews(d.news);
        } else {
          setNews(DEFAULT_EXCHANGE_NEWS);
        }
      })
      .catch(() => {
        setNews(DEFAULT_EXCHANGE_NEWS);
      });
  }, [syncCustodyFromServer]);

  // Live WebSocket market stream (uses local /ws when hosted with server.ts, otherwise direct Binance Vision WS)
  useEffect(() => {
    let alive = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let localWsWorked = false;

    const connectDirectAllTickers = () => {
      if (!alive) return;
      setDirectFeedActive(true);
      try {
        directTickerWsRef.current?.close();
      } catch {
        // ignore
      }
      const dws = new WebSocket('wss://data-stream.binance.vision/ws/!miniTicker@arr');
      directTickerWsRef.current = dws;

      dws.onopen = () => {
        setWsConnected(true);
      };

      dws.onmessage = (evt) => {
        try {
          const items = JSON.parse(evt.data as string) as Array<{
            s: string;
            c: string;
            o: string;
            h: string;
            l: string;
            v: string;
            q: string;
          }>;
          if (Array.isArray(items)) {
            setTickers((prev) => (prev.length > 0 ? applyMiniTickerUpdates(prev, items) : prev));
          }
        } catch {
          // ignore malformed ticker frame
        }
      };

      dws.onclose = () => {
        if (!alive) return;
        setWsConnected(false);
        reconnectTimer = setTimeout(connectDirectAllTickers, 2500);
      };
    };

    const connectLocal = () => {
      if (!alive) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        localWsWorked = true;
        setDirectFeedActive(false);
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            action: 'subscribe',
            symbol: activePairRef.current.replace('/', ''),
            interval: chartIntervalRef.current,
          })
        );
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data as string) as {
            type: string;
            tickers?: MarketTicker[];
            depth?: OrderBookSnapshot;
            trades?: MarketTrade[];
            trade?: MarketTrade | null;
            klines?: CandleBar[];
            kline?: CandleBar | null;
          };

          if (msg.type === 'init' || msg.type === 'snapshot') {
            if (msg.tickers) setTickers(msg.tickers);
            if (msg.depth) setOrderBook(msg.depth);
            if (msg.trades) setMarketTrades(msg.trades);
            if (msg.klines) setCandles(msg.klines);
          } else if (msg.type === 'tick') {
            if (msg.tickers) setTickers(msg.tickers);
            if (msg.depth) setOrderBook(msg.depth);
            if (msg.trade) {
              const newTrade = msg.trade;
              setMarketTrades((prev) => [newTrade, ...prev.slice(0, 49)]);
            }
            if (msg.kline) {
              const liveBar = msg.kline;
              setCandles((prev) => {
                if (prev.length === 0) return [liveBar];
                const last = prev[prev.length - 1];
                if (last.time === liveBar.time) {
                  const next = prev.slice(0, -1);
                  next.push(liveBar);
                  return next;
                }
                if (liveBar.time > last.time) {
                  return [...prev.slice(-299), liveBar];
                }
                return prev;
              });
            }
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!alive) return;
        if (localWsWorked) {
          reconnectTimer = setTimeout(connectLocal, 1500);
        } else {
          // No local WebSocket server (e.g. static Vercel deploy) -> use direct Binance Vision stream
          connectDirectAllTickers();
        }
      };
    };

    connectLocal();
    return () => {
      alive = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      directTickerWsRef.current?.close();
      directDetailWsRef.current?.close();
    };
  }, []);

  // Re-subscribe when activePair, chartInterval, or directFeedActive changes
  useEffect(() => {
    const rawSym = activePair.replace('/', '');
    const ws = wsRef.current;

    if (!directFeedActive && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action: 'subscribe', symbol: rawSym, interval: chartInterval }));
      return;
    }

    let cancelled = false;

    const hydratePair = async () => {
      if (!directFeedActive) {
        try {
          const [obRes, trRes, klRes] = await Promise.all([
            fetch(`/api/depth?symbol=${rawSym}`),
            fetch(`/api/trades?symbol=${rawSym}`),
            fetch(`/api/klines?symbol=${rawSym}&interval=${chartInterval}&limit=240`),
          ]);
          const isJson =
            obRes.ok &&
            trRes.ok &&
            klRes.ok &&
            obRes.headers.get('content-type')?.includes('application/json');
          if (isJson) {
            const [ob, tr, kl] = await Promise.all([obRes.json(), trRes.json(), klRes.json()]);
            if (cancelled) return;
            if (ob?.bids) setOrderBook(ob as OrderBookSnapshot);
            if (Array.isArray(tr?.trades)) setMarketTrades(tr.trades as MarketTrade[]);
            if (Array.isArray(kl?.bars)) setCandles(kl.bars as CandleBar[]);
            return;
          }
        } catch {
          // fall through to direct Binance Vision hydration
        }
      }

      const snap = await fetchDirectPairSnapshot(rawSym, chartInterval);
      if (cancelled) return;
      if (snap.depth) setOrderBook(snap.depth);
      if (snap.trades.length > 0) setMarketTrades(snap.trades);
      if (snap.candles.length > 0) setCandles(snap.candles);
    };

    void hydratePair();

    if (directFeedActive) {
      try {
        directDetailWsRef.current?.close();
      } catch {
        // ignore
      }
      const cfg = getPairConfigByRaw(rawSym);
      const lower = cfg.rawSymbol.toLowerCase();
      const validInterval = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'].includes(chartInterval)
        ? chartInterval
        : '1h';
      const detailWs = new WebSocket(
        `wss://data-stream.binance.vision/stream?streams=${lower}@depth20@500ms/${lower}@trade/${lower}@kline_${validInterval}`
      );
      directDetailWsRef.current = detailWs;

      detailWs.onmessage = (evt) => {
        if (cancelled) return;
        try {
          const packet = JSON.parse(evt.data as string) as {
            stream?: string;
            data?: Record<string, unknown>;
          };
          if (!packet?.stream || !packet?.data) return;

          if (packet.stream.includes('@depth20')) {
            const bidsRaw = (packet.data.bids as Array<[string, string]>) || [];
            const asksRaw = (packet.data.asks as Array<[string, string]>) || [];
            setOrderBook(buildOrderBookSnapshot(cfg.rawSymbol, bidsRaw, asksRaw));
          } else if (packet.stream.includes('@trade')) {
            const px = parseFloat(String(packet.data.p || '0'));
            const qty = parseFloat(String(packet.data.q || '0'));
            const time = Number(packet.data.T || Date.now());
            const isBuyerMaker = Boolean(packet.data.m);
            if (px > 0 && qty > 0) {
              const tr: MarketTrade = {
                id: `live_${cfg.rawSymbol}_${packet.data.t || Date.now()}`,
                symbol: cfg.symbol,
                price: roundToTick(px, cfg.tickSize),
                amount: qty,
                time,
                isBuyerMaker,
              };
              setMarketTrades((prev) => [tr, ...prev.slice(0, 49)]);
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
              const liveBar: CandleBar = {
                time: Math.floor(k.t / 1000),
                open: parseFloat(k.o),
                high: parseFloat(k.h),
                low: parseFloat(k.l),
                close: parseFloat(k.c),
                volume: parseFloat(k.v),
              };
              setCandles((prev) => {
                if (prev.length === 0) return [liveBar];
                const last = prev[prev.length - 1];
                if (last.time === liveBar.time) {
                  const next = prev.slice(0, -1);
                  next.push(liveBar);
                  return next;
                }
                if (liveBar.time > last.time) {
                  return [...prev.slice(-299), liveBar];
                }
                return prev;
              });
            }
          }
        } catch {
          // ignore malformed stream frame
        }
      };
    }

    return () => {
      cancelled = true;
      if (directFeedActive) {
        try {
          directDetailWsRef.current?.close();
        } catch {
          // ignore
        }
      }
    };
  }, [activePair, chartInterval, directFeedActive]);

  // Bootstrap new real user account in Firestore (zero starter balance; starts Unverified until KYC)
  const ensureUserInitialized = useCallback(async (user: User) => {
    const userRef = doc(db, 'users', user.uid);
    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }

    if (snap.exists()) return;

    const batch = writeBatch(db);
    const profilePayload: Record<string, unknown> = {
      uid: user.uid,
      cryptoxUid: generateCryptoxUid(user.uid),
      displayName: (user.displayName || user.email?.split('@')[0] || 'Trader').slice(0, 80),
      email: user.email || `${user.uid}@cryptox.local`,
      vipLevel: 'Regular User',
      kycStatus: 'Unverified',
      country: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.length <= 500) {
      profilePayload.photoURL = user.photoURL;
    }

    batch.set(userRef, profilePayload);

    batch.set(doc(db, 'users', user.uid, 'security', 'settings'), {
      userId: user.uid,
      twoFactorEnabled: false,
      totpSecretMasked: 'CX7A••••••••92KM',
      antiPhishingCode: '',
      withdrawalWhitelistEnabled: false,
      loginAlerts: true,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  }, []);

  // Auth listener + Firestore real-time subscriptions
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubKyc: (() => void) | null = null;
    let unsubWallets: (() => void) | null = null;
    let unsubOrders: (() => void) | null = null;
    let unsubTrades: (() => void) | null = null;
    let unsubTransfers: (() => void) | null = null;
    let unsubSecurity: (() => void) | null = null;
    let unsubKeys: (() => void) | null = null;
    let unsubCustody: (() => void) | null = null;
    let unsubWithdrawals: (() => void) | null = null;

    const cleanupSubs = () => {
      unsubProfile?.();
      unsubKyc?.();
      unsubWallets?.();
      unsubOrders?.();
      unsubTrades?.();
      unsubTransfers?.();
      unsubSecurity?.();
      unsubKeys?.();
      unsubCustody?.();
      unsubWithdrawals?.();
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupSubs();
      setFirebaseUser(user);

      if (!user || !user.emailVerified) {
        setUserProfile(null);
        setKycProfile(null);
        setWallets([]);
        setOrders([]);
        setUserTrades([]);
        setTransfers([]);
        setWithdrawalRequests([]);
        setSecuritySettings(null);
        setApiKeys([]);
        setPriceAlerts([]);
        void syncCustodyFromServer(null);
        setAuthLoading(false);
        return;
      }

      try {
        await ensureUserInitialized(user);
      } catch (err) {
        console.error(err);
      }

      try {
        const rawAlerts = localStorage.getItem(`cryptox_alerts_${user.uid}`);
        setPriceAlerts(rawAlerts ? (JSON.parse(rawAlerts) as PriceAlertItem[]) : []);
      } catch {
        setPriceAlerts([]);
      }

      void syncCustodyFromServer(user);

      const uid = user.uid;
      const userIsAdmin = Boolean(user.emailVerified && user.email === 'aryanad1234567890@gmail.com');

      unsubWithdrawals = onSnapshot(
        userIsAdmin
          ? query(collection(db, 'withdrawalRequests'), orderBy('createdAt', 'desc'))
          : query(collection(db, 'withdrawalRequests'), where('userId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as WithdrawalRequest);
          if (!userIsAdmin) {
            list.sort((a, b) => {
              const ta =
                typeof (a.createdAt as { toMillis?: () => number })?.toMillis === 'function'
                  ? (a.createdAt as { toMillis: () => number }).toMillis()
                  : 0;
              const tb =
                typeof (b.createdAt as { toMillis?: () => number })?.toMillis === 'function'
                  ? (b.createdAt as { toMillis: () => number }).toMillis()
                  : 0;
              return tb - ta;
            });
          }
          setWithdrawalRequests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'withdrawalRequests')
      );

      unsubCustody = onSnapshot(
        doc(db, 'config', 'custody'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as {
              evmAddress?: string;
              btcAddress?: string;
              updatedBy?: string;
              updatedAt?: unknown;
            };
            setCustodyConfig((prev) => {
              const isEnv = prev.source === 'env';
              const nextEvm = isEnv ? prev.evmAddress || data.evmAddress || '' : data.evmAddress || '';
              const nextBtc = isEnv ? prev.btcAddress || data.btcAddress || '' : data.btcAddress || '';
              return {
                evmAddress: nextEvm,
                btcAddress: nextBtc,
                source: isEnv ? 'env' : nextEvm || nextBtc ? 'firestore' : 'unconfigured',
                updatedBy: data.updatedBy,
                updatedAt: data.updatedAt,
              };
            });
          } else {
            void syncCustodyFromServer(user);
          }
        },
        () => {
          // Non-fatal if custody doc has not been created yet
        }
      );

      unsubProfile = onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) setUserProfile(snap.data() as UserProfile);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      );

      unsubKyc = onSnapshot(
        doc(db, 'users', uid, 'kyc', 'profile'),
        (snap) => {
          setKycProfile(snap.exists() ? (snap.data() as KycSubmission) : null);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/kyc/profile`)
      );

      unsubWallets = onSnapshot(
        collection(db, 'users', uid, 'wallets'),
        (snap) => {
          setWallets(snap.docs.map((d) => d.data() as WalletBalance));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/wallets`)
      );

      unsubOrders = onSnapshot(
        query(collection(db, 'users', uid, 'orders'), orderBy('createdAt', 'desc')),
        (snap) => {
          setOrders(snap.docs.map((d) => d.data() as TradeOrder));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/orders`)
      );

      unsubTrades = onSnapshot(
        query(collection(db, 'users', uid, 'trades'), orderBy('createdAt', 'desc')),
        (snap) => {
          setUserTrades(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ExecutedTrade) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/trades`)
      );

      unsubTransfers = onSnapshot(
        query(collection(db, 'users', uid, 'transfers'), orderBy('createdAt', 'desc')),
        (snap) => {
          setTransfers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as TransferRecord) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transfers`)
      );

      unsubSecurity = onSnapshot(
        doc(db, 'users', uid, 'security', 'settings'),
        (snap) => {
          if (snap.exists()) setSecuritySettings(snap.data() as SecuritySettings);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/security/settings`)
      );

      unsubKeys = onSnapshot(
        query(collection(db, 'users', uid, 'apiKeys'), orderBy('createdAt', 'desc')),
        (snap) => {
          setApiKeys(snap.docs.map((d) => ({ id: d.id, ...(d.data() as ApiKeyRecord) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/apiKeys`)
      );

      setAuthLoading(false);
    });

    return () => {
      cleanupSubs();
      unsubAuth();
    };
  }, [ensureUserInitialized, syncCustodyFromServer]);

  // Synthetic house-counterparty limit auto-fill watcher is disabled to keep exchange custody 100% solvent.
  // Real trades execute non-custodially on-chain via Web3 DEX Swap (MetaMask + ParaSwap/PancakeSwap/Uniswap).

  const persistAlerts = useCallback(
    (uid: string | undefined, next: PriceAlertItem[]) => {
      if (!uid) return;
      try {
        localStorage.setItem(`cryptox_alerts_${uid}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const addPriceAlert = useCallback(
    (symbol: string, condition: 'ABOVE' | 'BELOW', targetPrice: number) => {
      if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
        pushToast({ type: 'error', title: 'Invalid Target Price', message: 'Enter a positive price threshold.' });
        return;
      }
      const nextItem: PriceAlertItem = {
        id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        symbol,
        condition,
        targetPrice,
        active: true,
        createdAt: Date.now(),
      };
      setPriceAlerts((prev) => {
        const next = [nextItem, ...prev].slice(0, 25);
        persistAlerts(firebaseUser?.uid, next);
        return next;
      });
      pushToast({
        type: 'success',
        title: 'Price Alert Armed',
        message: `${symbol} ${condition === 'ABOVE' ? '≥' : '≤'} $${targetPrice}`,
      });
    },
    [firebaseUser?.uid, persistAlerts, pushToast]
  );

  const removePriceAlert = useCallback(
    (id: string) => {
      setPriceAlerts((prev) => {
        const next = prev.filter((a) => a.id !== id);
        persistAlerts(firebaseUser?.uid, next);
        return next;
      });
    },
    [firebaseUser?.uid, persistAlerts]
  );

  const togglePriceAlert = useCallback(
    (id: string) => {
      setPriceAlerts((prev) => {
        const next = prev.map((a) =>
          a.id === id ? { ...a, active: !a.active, triggeredAt: !a.active ? undefined : a.triggeredAt } : a
        );
        persistAlerts(firebaseUser?.uid, next);
        return next;
      });
    },
    [firebaseUser?.uid, persistAlerts]
  );

  // Evaluate live WebSocket prices against active alerts
  useEffect(() => {
    const currentAlerts = priceAlertsRef.current;
    if (!currentAlerts.length || !tickers.length) return;

    const tickerMap = new Map(tickers.map((t) => [t.symbol, t.price]));
    const triggered: PriceAlertItem[] = [];

    for (const alert of currentAlerts) {
      if (!alert.active) continue;
      const livePx = tickerMap.get(alert.symbol);
      if (!livePx) continue;
      if (
        (alert.condition === 'ABOVE' && livePx >= alert.targetPrice) ||
        (alert.condition === 'BELOW' && livePx <= alert.targetPrice)
      ) {
        triggered.push(alert);
      }
    }

    if (triggered.length > 0) {
      const triggeredIds = new Set(triggered.map((t) => t.id));
      const now = Date.now();
      setPriceAlerts((prev) => {
        const next = prev.map((a) => (triggeredIds.has(a.id) ? { ...a, active: false, triggeredAt: now } : a));
        persistAlerts(firebaseUser?.uid, next);
        return next;
      });
      for (const hit of triggered) {
        pushToast({
          type: 'info',
          title: `Price Alert: ${hit.symbol}`,
          message: `Crossed ${hit.condition === 'ABOVE' ? 'above' : 'below'} $${hit.targetPrice}`,
        });
      }
    }
  }, [tickers, firebaseUser?.uid, persistAlerts, pushToast]);

  const login = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast({ type: 'success', title: 'Signed in to CryptoX', message: 'Your wallets and orders are synced.' });
    } catch (error) {
      const formatted = formatFirebaseAuthError(error);
      pushToast({
        type: 'error',
        title: 'Sign-In Cancelled',
        message: formatted.message,
      });
    }
  }, [pushToast]);

  const loginWithEmail = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; code?: string; needsVerification?: boolean }> => {
      try {
        const cred = await signInWithEmail(email, password);
        if (!cred.user.emailVerified) {
          pushToast({
            type: 'info',
            title: 'Verify Your Email',
            message: `Check ${cred.user.email} and verify your address to unlock the exchange.`,
          });
          return { ok: true, needsVerification: true };
        }
        pushToast({ type: 'success', title: 'Signed in to CryptoX', message: 'Your wallets and orders are synced.' });
        return { ok: true, needsVerification: false };
      } catch (error) {
        const formatted = formatFirebaseAuthError(error);
        pushToast({ type: 'error', title: 'Email Sign-In Failed', message: formatted.message });
        return { ok: false, error: formatted.message, code: formatted.code };
      }
    },
    [pushToast]
  );

  const registerWithEmailAccount = useCallback(
    async (
      displayName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; code?: string; needsVerification?: boolean }> => {
      try {
        const user = await registerWithEmail(displayName, email, password);
        pushToast({
          type: 'success',
          title: 'Verification Email Sent',
          message: `Check ${user.email || email} to verify your CryptoX account before entering.`,
        });
        return { ok: true, needsVerification: !user.emailVerified };
      } catch (error) {
        const formatted = formatFirebaseAuthError(error);
        pushToast({ type: 'error', title: 'Registration Failed', message: formatted.message });
        return { ok: false, error: formatted.message, code: formatted.code };
      }
    },
    [pushToast]
  );

  const resetPasswordForEmail = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!email.trim()) {
        return { ok: false, error: 'Enter your email address first.' };
      }
      try {
        await sendPasswordReset(email);
        pushToast({
          type: 'success',
          title: 'Password Reset Sent',
          message: `Check ${email.trim()} for your reset link.`,
        });
        return { ok: true };
      } catch (error) {
        const formatted = formatFirebaseAuthError(error);
        pushToast({ type: 'error', title: 'Reset Failed', message: formatted.message });
        return { ok: false, error: formatted.message };
      }
    },
    [pushToast]
  );

  const resendVerification = useCallback(async (): Promise<boolean> => {
    try {
      await resendVerificationEmail();
      pushToast({
        type: 'success',
        title: 'Verification Link Resent',
        message: `Check ${auth.currentUser?.email || 'your inbox'} (and spam folder).`,
      });
      return true;
    } catch (error) {
      const formatted = formatFirebaseAuthError(error);
      pushToast({ type: 'error', title: 'Unable to Resend', message: formatted.message });
      return false;
    }
  }, [pushToast]);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    try {
      const verified = await reloadCurrentUser();
      if (verified && auth.currentUser) {
        setFirebaseUser({ ...auth.currentUser } as User);
        try {
          await ensureUserInitialized(auth.currentUser);
        } catch (err) {
          console.error(err);
        }
        window.location.reload();
        return true;
      }
      pushToast({
        type: 'info',
        title: 'Not Verified Yet',
        message: 'Click the verification link sent to your email first, then tap Refresh again.',
      });
      return false;
    } catch (error) {
      const formatted = formatFirebaseAuthError(error);
      pushToast({ type: 'error', title: 'Verification Check Failed', message: formatted.message });
      return false;
    }
  }, [ensureUserInitialized, pushToast]);

  const logout = useCallback(async () => {
    await signOutUser();
    pushToast({ type: 'info', title: 'Signed out', message: 'Session closed securely.' });
  }, [pushToast]);

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<boolean> => {
      if (!firebaseUser) {
        pushToast({ type: 'info', title: 'Sign in required', message: 'Sign in with Google to place live orders.' });
        return false;
      }
      if (userProfile?.kycStatus === 'Unverified') {
        pushToast({
          type: 'error',
          title: 'KYC Verification Required',
          message: 'Complete Identity Verification (KYC) under Account → Identification before trading.',
        });
        return false;
      }
      const uid = firebaseUser.uid;
      const ticker = tickers.find((t) => t.symbol === input.symbol);
      if (!ticker) {
        pushToast({ type: 'error', title: 'Unknown pair', message: `Pair ${input.symbol} not found.` });
        return false;
      }

      const [baseAsset, quoteAsset] = input.symbol.split('/');
      const effectivePrice = input.type === 'MARKET' ? ticker.price : input.price;
      const requiredTotal = Number((effectivePrice * input.amount).toFixed(6));

      if (!Number.isFinite(input.amount) || input.amount <= 0 || !Number.isFinite(requiredTotal) || requiredTotal <= 0) {
        pushToast({ type: 'error', title: 'Invalid order size', message: 'Enter a valid price and amount.' });
        return false;
      }

      // Check local balance before matching
      const baseWal = wallets.find((w) => w.asset === baseAsset);
      const quoteWal = wallets.find((w) => w.asset === quoteAsset);

      if (input.tradeMode === 'spot') {
        if (input.side === 'BUY') {
          const avbl = quoteWal?.spotAvailable ?? 0;
          if (avbl + 1e-8 < requiredTotal) {
            pushToast({
              type: 'error',
              title: 'Insufficient Spot Balance',
              message: `Available ${avbl.toFixed(4)} ${quoteAsset} < required ${requiredTotal.toFixed(4)} ${quoteAsset}`,
            });
            return false;
          }
        } else {
          const avbl = baseWal?.spotAvailable ?? 0;
          if (avbl + 1e-8 < input.amount) {
            pushToast({
              type: 'error',
              title: 'Insufficient Spot Balance',
              message: `Available ${avbl.toFixed(6)} ${baseAsset} < required ${input.amount} ${baseAsset}`,
            });
            return false;
          }
        }
      } else {
        // Margin buying power check using total margin collateral * leverage
        const marginCollateralUsd = wallets.reduce(
          (acc, w) => acc + w.marginCollateral * getAssetUsdPrice(w.asset, tickers),
          0
        );
        const marginDebtUsd = wallets.reduce(
          (acc, w) => acc + (w.marginBorrowed + w.marginInterest) * getAssetUsdPrice(w.asset, tickers),
          0
        );
        const orderUsd = requiredTotal * getAssetUsdPrice(quoteAsset, tickers);
        const maxPower = Math.max(0, marginCollateralUsd * input.leverage - marginDebtUsd);
        if (orderUsd > maxPower + 1e-6) {
          pushToast({
            type: 'error',
            title: 'Insufficient Margin Buying Power',
            message: `Transfer funds to Margin or reduce order size (Max power: $${maxPower.toFixed(2)}).`,
          });
          return false;
        }
      }

      // Call server-side matching engine
      let matchResult: {
        status: 'FILLED' | 'OPEN';
        avgPrice: number;
        filledAmount: number;
        total: number;
        fee: number;
        feeAsset: string;
        role: 'MAKER' | 'TAKER';
      };
      try {
        const res = await fetch('/api/orders/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            symbol: input.symbol,
            side: input.side,
            type: input.type,
            price: effectivePrice,
            stopPrice: input.stopPrice ?? 0,
            amount: input.amount,
            tradeMode: input.tradeMode,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Matching rejected');
        }
        matchResult = await res.json();
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Order Matching Error',
          message: err instanceof Error ? err.message : 'Unable to route order.',
        });
        return false;
      }

      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      try {
        await runTransaction(db, async (tx) => {
          const baseRef = doc(db, 'users', uid, 'wallets', baseAsset);
          const quoteRef = doc(db, 'users', uid, 'wallets', quoteAsset);
          const baseSnap = await tx.get(baseRef);
          const quoteSnap = await tx.get(quoteRef);

          const baseBal: WalletBalance = baseSnap.exists()
            ? (baseSnap.data() as WalletBalance)
            : {
                userId: uid,
                asset: baseAsset,
                spotAvailable: 0,
                spotLocked: 0,
                fundingAvailable: 0,
                marginCollateral: 0,
                marginBorrowed: 0,
                marginInterest: 0,
              };
          const quoteBal: WalletBalance = quoteSnap.exists()
            ? (quoteSnap.data() as WalletBalance)
            : {
                userId: uid,
                asset: quoteAsset,
                spotAvailable: 0,
                spotLocked: 0,
                fundingAvailable: 0,
                marginCollateral: 0,
                marginBorrowed: 0,
                marginInterest: 0,
              };

          if (input.tradeMode === 'spot') {
            if (matchResult.status === 'FILLED') {
              if (input.side === 'BUY') {
                if (quoteBal.spotAvailable + 1e-8 < matchResult.total) {
                  throw new Error(`Insufficient ${quoteAsset} balance`);
                }
                tx.set(quoteRef, {
                  ...quoteBal,
                  spotAvailable: Math.max(0, Number((quoteBal.spotAvailable - matchResult.total).toFixed(8))),
                  updatedAt: serverTimestamp(),
                });
                tx.set(baseRef, {
                  ...baseBal,
                  spotAvailable: Number(
                    (baseBal.spotAvailable + matchResult.filledAmount - matchResult.fee).toFixed(8)
                  ),
                  updatedAt: serverTimestamp(),
                });
              } else {
                if (baseBal.spotAvailable + 1e-8 < matchResult.filledAmount) {
                  throw new Error(`Insufficient ${baseAsset} balance`);
                }
                tx.set(baseRef, {
                  ...baseBal,
                  spotAvailable: Math.max(0, Number((baseBal.spotAvailable - matchResult.filledAmount).toFixed(8))),
                  updatedAt: serverTimestamp(),
                });
                tx.set(quoteRef, {
                  ...quoteBal,
                  spotAvailable: Number((quoteBal.spotAvailable + matchResult.total - matchResult.fee).toFixed(8)),
                  updatedAt: serverTimestamp(),
                });
              }
            } else {
              // OPEN resting limit order -> lock Spot funds
              if (input.side === 'BUY') {
                tx.set(quoteRef, {
                  ...quoteBal,
                  spotAvailable: Math.max(0, Number((quoteBal.spotAvailable - requiredTotal).toFixed(8))),
                  spotLocked: Number((quoteBal.spotLocked + requiredTotal).toFixed(8)),
                  updatedAt: serverTimestamp(),
                });
              } else {
                tx.set(baseRef, {
                  ...baseBal,
                  spotAvailable: Math.max(0, Number((baseBal.spotAvailable - input.amount).toFixed(8))),
                  spotLocked: Number((baseBal.spotLocked + input.amount).toFixed(8)),
                  updatedAt: serverTimestamp(),
                });
              }
            }
          } else {
            // Margin order (auto-borrow shortfall if leveraged!)
            if (matchResult.status === 'FILLED') {
              if (input.side === 'BUY') {
                const shortfall = Math.max(0, matchResult.total - quoteBal.marginCollateral);
                tx.set(quoteRef, {
                  ...quoteBal,
                  marginCollateral: Math.max(0, Number((quoteBal.marginCollateral - matchResult.total).toFixed(8))),
                  marginBorrowed: Number((quoteBal.marginBorrowed + shortfall).toFixed(8)),
                  updatedAt: serverTimestamp(),
                });
                tx.set(baseRef, {
                  ...baseBal,
                  marginCollateral: Number(
                    (baseBal.marginCollateral + matchResult.filledAmount - matchResult.fee).toFixed(8)
                  ),
                  updatedAt: serverTimestamp(),
                });
              } else {
                const shortfall = Math.max(0, matchResult.filledAmount - baseBal.marginCollateral);
                tx.set(baseRef, {
                  ...baseBal,
                  marginCollateral: Math.max(
                    0,
                    Number((baseBal.marginCollateral - matchResult.filledAmount).toFixed(8))
                  ),
                  marginBorrowed: Number((baseBal.marginBorrowed + shortfall).toFixed(8)),
                  updatedAt: serverTimestamp(),
                });
                tx.set(quoteRef, {
                  ...quoteBal,
                  marginCollateral: Number(
                    (quoteBal.marginCollateral + matchResult.total - matchResult.fee).toFixed(8)
                  ),
                  updatedAt: serverTimestamp(),
                });
              }
            }
          }

          tx.set(doc(db, 'users', uid, 'orders', orderId), {
            userId: uid,
            orderId,
            symbol: input.symbol,
            baseAsset,
            quoteAsset,
            tradeMode: input.tradeMode,
            side: input.side,
            type: input.type,
            price: matchResult.avgPrice,
            stopPrice: input.stopPrice ?? 0,
            amount: input.amount,
            filledAmount: matchResult.filledAmount,
            total: matchResult.total,
            fee: matchResult.fee,
            feeAsset: matchResult.feeAsset,
            leverage: input.tradeMode === 'spot' ? 1 : input.leverage,
            status: matchResult.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (matchResult.status === 'FILLED') {
            const tradeId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            tx.set(doc(db, 'users', uid, 'trades', tradeId), {
              userId: uid,
              orderId,
              symbol: input.symbol,
              tradeMode: input.tradeMode,
              side: input.side,
              price: matchResult.avgPrice,
              amount: matchResult.filledAmount,
              total: matchResult.total,
              fee: matchResult.fee,
              feeAsset: matchResult.feeAsset,
              role: matchResult.role,
              createdAt: serverTimestamp(),
            });
          }
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes('Insufficient')) {
          pushToast({ type: 'error', title: 'Balance Rejected', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/orders/${orderId}`);
      }

      pushToast({
        type: 'success',
        title: matchResult.status === 'FILLED' ? 'Order Filled' : 'Limit Order Placed',
        message: `${input.side} ${input.amount} ${baseAsset} @ ${matchResult.avgPrice} ${quoteAsset}`,
      });
      return true;
    },
    [firebaseUser, userProfile, tickers, wallets, pushToast]
  );

  const cancelOrder = useCallback(
    async (order: TradeOrder) => {
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      try {
        await runTransaction(db, async (tx) => {
          const ordRef = doc(db, 'users', uid, 'orders', order.orderId);
          const ordSnap = await tx.get(ordRef);
          if (!ordSnap.exists()) return;
          const current = ordSnap.data() as TradeOrder;
          if (current.status !== 'OPEN' && current.status !== 'PARTIALLY_FILLED') return;

          if (current.tradeMode === 'spot') {
            const unlockAsset = current.side === 'BUY' ? current.quoteAsset : current.baseAsset;
            const unlockQty = current.side === 'BUY' ? current.total : current.amount - current.filledAmount;
            const wRef = doc(db, 'users', uid, 'wallets', unlockAsset);
            const wSnap = await tx.get(wRef);
            if (wSnap.exists()) {
              const wb = wSnap.data() as WalletBalance;
              const release = Math.min(wb.spotLocked, unlockQty);
              tx.update(wRef, {
                spotAvailable: Number((wb.spotAvailable + release).toFixed(8)),
                spotLocked: Math.max(0, Number((wb.spotLocked - release).toFixed(8))),
                updatedAt: serverTimestamp(),
              });
            }
          }

          tx.update(ordRef, {
            status: 'CANCELED',
            updatedAt: serverTimestamp(),
          });
        });
        pushToast({ type: 'info', title: 'Order Canceled', message: `${order.symbol} ${order.side} order canceled.` });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/orders/${order.orderId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const cancelAllOrders = useCallback(async () => {
    const open = orders.filter((o) => o.status === 'OPEN' || o.status === 'PARTIALLY_FILLED');
    for (const o of open) {
      await cancelOrder(o);
    }
  }, [orders, cancelOrder]);

  const transferFunds = useCallback(
    async (params: {
      asset: string;
      amount: number;
      fromAccount: 'Spot' | 'Funding' | 'Cross Margin';
      toAccount: 'Spot' | 'Funding' | 'Cross Margin';
    }): Promise<boolean> => {
      if (!firebaseUser) return false;
      if (params.fromAccount === params.toAccount || params.amount <= 0) return false;
      const uid = firebaseUser.uid;
      const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const fieldFor = (acc: 'Spot' | 'Funding' | 'Cross Margin') =>
        acc === 'Spot' ? 'spotAvailable' : acc === 'Funding' ? 'fundingAvailable' : 'marginCollateral';

      try {
        await runTransaction(db, async (tx) => {
          const wRef = doc(db, 'users', uid, 'wallets', params.asset);
          const wSnap = await tx.get(wRef);
          if (!wSnap.exists()) throw new Error(`No ${params.asset} balance`);
          const wb = wSnap.data() as WalletBalance;
          const fromField = fieldFor(params.fromAccount);
          const toField = fieldFor(params.toAccount);

          if (wb[fromField] + 1e-8 < params.amount) {
            throw new Error(`Insufficient ${params.asset} in ${params.fromAccount}`);
          }

          tx.update(wRef, {
            [fromField]: Math.max(0, Number((wb[fromField] - params.amount).toFixed(8))),
            [toField]: Number((wb[toField] + params.amount).toFixed(8)),
            updatedAt: serverTimestamp(),
          });

          tx.set(doc(db, 'users', uid, 'transfers', txId), {
            userId: uid,
            type: 'TRANSFER',
            asset: params.asset,
            toAsset: params.asset,
            amount: params.amount,
            toAmount: params.amount,
            network: 'INTERNAL',
            address: 'Internal Wallet',
            txHash: txId,
            fromAccount: params.fromAccount,
            toAccount: params.toAccount,
            fee: 0,
            status: 'COMPLETED',
            createdAt: serverTimestamp(),
          });
        });

        pushToast({
          type: 'success',
          title: 'Transfer Completed',
          message: `Moved ${params.amount} ${params.asset} from ${params.fromAccount} to ${params.toAccount}`,
        });
        return true;
      } catch (error) {
        if (error instanceof Error && error.message.includes('Insufficient')) {
          pushToast({ type: 'error', title: 'Transfer Failed', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transfers/${txId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const verifyAndCreditDeposit = useCallback(
    async (params: {
      asset: string;
      network: string;
      txHash: string;
    }): Promise<OnChainVerifyResult | null> => {
      if (!firebaseUser) {
        pushToast({ type: 'info', title: 'Sign in required', message: 'Sign in to verify and credit deposits.' });
        return null;
      }
      const cleanHash = params.txHash.trim();
      if (!cleanHash) {
        pushToast({ type: 'error', title: 'Transaction Hash Required', message: 'Paste an on-chain transaction hash.' });
        return null;
      }

      let result: OnChainVerifyResult;
      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/deposits/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            asset: params.asset,
            network: params.network,
            txHash: cleanHash,
          }),
        });
        const data = (await res.json()) as OnChainVerifyResult & { error?: string };
        if (!res.ok || !data.verified) {
          throw new Error(data.error || data.reason || 'On-chain transaction could not be verified.');
        }
        result = data;
      } catch (error) {
        pushToast({
          type: 'error',
          title: 'On-Chain Verification Failed',
          message: error instanceof Error ? error.message : 'Unable to verify transaction on blockchain RPC.',
        });
        return null;
      }

      const uid = firebaseUser.uid;
      const sanitizedHash = result.txHash.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const claimId = `${result.network}_${sanitizedHash}`;
      const txId = `dep_${sanitizedHash}`;

      try {
        await runTransaction(db, async (tx) => {
          const claimedRef = doc(db, 'claimedDeposits', claimId);
          const transferRef = doc(db, 'users', uid, 'transfers', txId);
          const wRef = doc(db, 'users', uid, 'wallets', result.asset);

          const [claimedSnap, existingDep, wSnap] = await Promise.all([
            tx.get(claimedRef),
            tx.get(transferRef),
            tx.get(wRef),
          ]);

          if (claimedSnap.exists() || existingDep.exists()) {
            throw new Error('This on-chain transaction hash has already been claimed on CryptoX.');
          }

          const wb: WalletBalance = wSnap.exists()
            ? (wSnap.data() as WalletBalance)
            : {
                userId: uid,
                asset: result.asset,
                spotAvailable: 0,
                spotLocked: 0,
                fundingAvailable: 0,
                marginCollateral: 0,
                marginBorrowed: 0,
                marginInterest: 0,
              };

          tx.set(claimedRef, {
            network: result.network,
            asset: result.asset,
            txHash: result.txHash.slice(0, 128),
            amount: result.amount,
            toAddress: (result.to || 'Exchange Custody').slice(0, 128),
            claimedByUid: uid,
            claimedAt: serverTimestamp(),
          });

          tx.set(wRef, {
            ...wb,
            spotAvailable: Number((wb.spotAvailable + result.amount).toFixed(8)),
            updatedAt: serverTimestamp(),
          });

          tx.set(transferRef, {
            userId: uid,
            type: 'DEPOSIT',
            asset: result.asset,
            toAsset: result.asset,
            amount: result.amount,
            toAmount: result.amount,
            network: result.network,
            address: (result.to || 'Exchange Custody').slice(0, 128),
            txHash: result.txHash.slice(0, 128),
            fromAccount: (result.from || 'External Chain').slice(0, 32),
            toAccount: 'Spot',
            fee: 0,
            status: 'COMPLETED',
            createdAt: serverTimestamp(),
          });
        });

        pushToast({
          type: 'success',
          title: 'On-Chain Deposit Credited',
          message: `+${result.amount} ${result.asset} received in Exchange Custody & credited (${result.confirmations} confirmations).`,
        });
        return result;
      } catch (error) {
        if (
          error instanceof Error &&
          (error.message.includes('already been claimed') || error.message.includes('already been credited'))
        ) {
          pushToast({ type: 'error', title: 'Duplicate Transaction', message: error.message });
          return null;
        }
        handleFirestoreError(error, OperationType.WRITE, `claimedDeposits/${claimId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const isAdmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser.email === 'aryanad1234567890@gmail.com'
  );

  const saveCustodyConfig = useCallback(
    async (evmAddress: string, btcAddress: string): Promise<boolean> => {
      if (!firebaseUser || !isAdmin || !firebaseUser.email) {
        pushToast({
          type: 'error',
          title: 'Admin Access Required',
          message: 'Only the authorized CryptoX exchange owner can modify custody wallets.',
        });
        return false;
      }

      const cleanEvm = evmAddress.trim();
      const cleanBtc = btcAddress.trim();

      if (cleanEvm && !/^0x[a-fA-F0-9]{40}$/.test(cleanEvm)) {
        pushToast({
          type: 'error',
          title: 'Invalid EVM Address',
          message: 'Enter a valid 0x... 42-character EVM address (ETH / BSC / ARB).',
        });
        return false;
      }

      if (cleanBtc && !/^(bc1[a-zA-Z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(cleanBtc)) {
        pushToast({
          type: 'error',
          title: 'Invalid Bitcoin Address',
          message: 'Enter a valid Bitcoin mainnet address (bc1q..., 1..., or 3...).',
        });
        return false;
      }

      if (!cleanEvm && !cleanBtc) {
        pushToast({
          type: 'error',
          title: 'Custody Wallet Required',
          message: 'Provide at least an EVM (0x...) or Bitcoin custody wallet address.',
        });
        return false;
      }

      try {
        await setDoc(doc(db, 'config', 'custody'), {
          evmAddress: cleanEvm,
          btcAddress: cleanBtc,
          updatedBy: firebaseUser.email,
          updatedAt: serverTimestamp(),
        });
        await syncCustodyFromServer(firebaseUser);
        pushToast({
          type: 'success',
          title: 'Exchange Custody Wallets Saved',
          message: 'All user deposits are now strictly verified against your exchange wallets.',
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'config/custody');
      }
    },
    [firebaseUser, isAdmin, pushToast, syncCustodyFromServer]
  );

  const withdrawCrypto = useCallback(
    async (params: {
      asset: string;
      amount: number;
      network: string;
      address: string;
      fee: number;
      twoFaCode?: string;
    }): Promise<boolean> => {
      if (!firebaseUser || params.amount <= 0) return false;
      if (userProfile?.kycStatus === 'Unverified') {
        pushToast({
          type: 'error',
          title: 'KYC Required for Withdrawals',
          message: 'Complete Identity Verification (KYC) before withdrawing assets.',
        });
        return false;
      }
      if (securitySettings?.twoFactorEnabled && (!params.twoFaCode || params.twoFaCode.length !== 6)) {
        pushToast({ type: 'error', title: '2FA Required', message: 'Enter your 6-digit Authenticator code.' });
        return false;
      }

      const cleanAddress = params.address.trim();
      const net = params.network.toUpperCase();
      if (net === 'BTC') {
        if (!/^(bc1[a-zA-Z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(cleanAddress)) {
          pushToast({
            type: 'error',
            title: 'Invalid Bitcoin Address',
            message: 'Enter a valid Bitcoin mainnet address (bc1q..., 1..., or 3...).',
          });
          return false;
        }
      } else if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddress)) {
        pushToast({
          type: 'error',
          title: 'Invalid EVM Address',
          message: `Enter a valid 0x... 42-character ${net} wallet address.`,
        });
        return false;
      }

      const netReceive = Math.max(0, Number((params.amount - params.fee).toFixed(8)));
      if (netReceive <= 0) {
        pushToast({
          type: 'error',
          title: 'Amount Too Low',
          message: `Withdrawal amount must exceed network fee (${params.fee} ${params.asset}).`,
        });
        return false;
      }

      const uid = firebaseUser.uid;
      const txId = `wd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      try {
        await runTransaction(db, async (tx) => {
          const wRef = doc(db, 'users', uid, 'wallets', params.asset);
          const wSnap = await tx.get(wRef);
          if (!wSnap.exists()) throw new Error(`Insufficient ${params.asset}`);
          const wb = wSnap.data() as WalletBalance;
          if (wb.spotAvailable + 1e-8 < params.amount) {
            throw new Error(`Insufficient Spot ${params.asset} balance`);
          }

          tx.update(wRef, {
            spotAvailable: Math.max(0, Number((wb.spotAvailable - params.amount).toFixed(8))),
            updatedAt: serverTimestamp(),
          });

          tx.set(doc(db, 'users', uid, 'transfers', txId), {
            userId: uid,
            type: 'WITHDRAW',
            asset: params.asset,
            toAsset: params.asset,
            amount: params.amount,
            toAmount: netReceive,
            network: net,
            address: cleanAddress.slice(0, 128),
            txHash: txId,
            fromAccount: 'Spot',
            toAccount: 'External Chain',
            fee: params.fee,
            status: 'PENDING',
            createdAt: serverTimestamp(),
          });

          tx.set(doc(db, 'withdrawalRequests', txId), {
            requestId: txId,
            userId: uid,
            userEmail: (firebaseUser.email || `${uid}@cryptox.local`).slice(0, 160),
            asset: params.asset,
            network: net,
            address: cleanAddress.slice(0, 128),
            amount: params.amount,
            fee: params.fee,
            netAmount: netReceive,
            status: 'PENDING',
            payoutTxHash: '',
            adminNote: '',
            processedBy: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        pushToast({
          type: 'success',
          title: 'Withdrawal Queued',
          message: `${netReceive} ${params.asset} queued on ${net} for 1-click MetaMask admin payout.`,
        });
        return true;
      } catch (error) {
        if (error instanceof Error && error.message.includes('Insufficient')) {
          pushToast({ type: 'error', title: 'Withdrawal Rejected', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.WRITE, `withdrawalRequests/${txId}`);
      }
    },
    [firebaseUser, userProfile, securitySettings, pushToast]
  );

  const completeWithdrawalRequest = useCallback(
    async (req: WithdrawalRequest, payoutTxHash: string, adminNote?: string): Promise<boolean> => {
      if (!firebaseUser || !isAdmin || !firebaseUser.email) {
        pushToast({ type: 'error', title: 'Admin Required', message: 'Only the exchange admin can settle withdrawals.' });
        return false;
      }
      const cleanHash = payoutTxHash.trim();
      if (cleanHash.length < 10) {
        pushToast({ type: 'error', title: 'Invalid TxHash', message: 'Provide a valid on-chain transaction hash.' });
        return false;
      }

      try {
        await runTransaction(db, async (tx) => {
          const reqRef = doc(db, 'withdrawalRequests', req.requestId);
          const trRef = doc(db, 'users', req.userId, 'transfers', req.requestId);
          const [reqSnap, trSnap] = await Promise.all([tx.get(reqRef), tx.get(trRef)]);

          if (!reqSnap.exists()) throw new Error('Withdrawal request not found.');
          if (reqSnap.data().status !== 'PENDING') {
            throw new Error(`Withdrawal is already ${reqSnap.data().status}.`);
          }

          tx.update(reqRef, {
            status: 'COMPLETED',
            payoutTxHash: cleanHash.slice(0, 128),
            adminNote: (adminNote || 'Paid via MetaMask Custody').slice(0, 160),
            processedBy: firebaseUser.email,
            updatedAt: serverTimestamp(),
          });

          if (trSnap.exists() && trSnap.data().status === 'PENDING') {
            tx.update(trRef, {
              status: 'COMPLETED',
              txHash: cleanHash.slice(0, 128),
            });
          }
        });

        pushToast({
          type: 'success',
          title: 'Withdrawal Settled On-Chain',
          message: `Sent ${req.netAmount} ${req.asset} to ${req.address.slice(0, 8)}...`,
        });
        return true;
      } catch (error) {
        if (error instanceof Error && (error.message.includes('already') || error.message.includes('not found'))) {
          pushToast({ type: 'error', title: 'Settlement Blocked', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.UPDATE, `withdrawalRequests/${req.requestId}`);
      }
    },
    [firebaseUser, isAdmin, pushToast]
  );

  const rejectWithdrawalRequest = useCallback(
    async (req: WithdrawalRequest, reason: string): Promise<boolean> => {
      if (!firebaseUser || !isAdmin || !firebaseUser.email) {
        pushToast({ type: 'error', title: 'Admin Required', message: 'Only the exchange admin can reject withdrawals.' });
        return false;
      }

      try {
        await runTransaction(db, async (tx) => {
          const reqRef = doc(db, 'withdrawalRequests', req.requestId);
          const trRef = doc(db, 'users', req.userId, 'transfers', req.requestId);
          const wRef = doc(db, 'users', req.userId, 'wallets', req.asset);
          const [reqSnap, trSnap, wSnap] = await Promise.all([tx.get(reqRef), tx.get(trRef), tx.get(wRef)]);

          if (!reqSnap.exists()) throw new Error('Withdrawal request not found.');
          if (reqSnap.data().status !== 'PENDING') {
            throw new Error(`Withdrawal is already ${reqSnap.data().status}.`);
          }

          if (wSnap.exists()) {
            const wb = wSnap.data() as WalletBalance;
            tx.update(wRef, {
              spotAvailable: Number((wb.spotAvailable + req.amount).toFixed(8)),
              updatedAt: serverTimestamp(),
            });
          }

          tx.update(reqRef, {
            status: 'REJECTED',
            payoutTxHash: '',
            adminNote: (reason || 'Rejected & refunded by admin').slice(0, 160),
            processedBy: firebaseUser.email,
            updatedAt: serverTimestamp(),
          });

          if (trSnap.exists() && trSnap.data().status === 'PENDING') {
            tx.update(trRef, {
              status: 'REJECTED',
            });
          }
        });

        pushToast({
          type: 'info',
          title: 'Withdrawal Rejected & Refunded',
          message: `Refunded ${req.amount} ${req.asset} back to user Spot wallet.`,
        });
        return true;
      } catch (error) {
        if (error instanceof Error && (error.message.includes('already') || error.message.includes('not found'))) {
          pushToast({ type: 'error', title: 'Action Blocked', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.UPDATE, `withdrawalRequests/${req.requestId}`);
      }
    },
    [firebaseUser, isAdmin, pushToast]
  );

  const convertCrypto = useCallback(
    async (): Promise<boolean> => {
      pushToast({
        type: 'info',
        title: 'Use Real On-Chain DEX Swap',
        message: 'Synthetic house conversions are disabled. Swap directly via MetaMask & ParaSwap/PancakeSwap/Uniswap.',
      });
      return false;
    },
    [pushToast]
  );

  const recordDexSwap = useCallback(
    async (params: {
      network: 'BSC' | 'ARB' | 'ETH';
      srcAsset: string;
      destAsset: string;
      srcAmount: number;
      destAmount: number;
      walletAddress: string;
      txHash: string;
      routeLabel: string;
      feeAmount: number;
    }) => {
      if (!firebaseUser || !params.txHash || params.srcAmount <= 0) return;
      const uid = firebaseUser.uid;
      const sanitized = params.txHash.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
      const txId = `dex_${sanitized || Date.now()}`;
      try {
        await setDoc(doc(db, 'users', uid, 'transfers', txId), {
          userId: uid,
          type: 'CONVERT',
          asset: params.srcAsset.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'TOKEN',
          toAsset: params.destAsset.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'TOKEN',
          amount: params.srcAmount,
          toAmount: Math.max(0, params.destAmount),
          network: `DEX_${params.network}`.slice(0, 32),
          address: params.walletAddress.slice(0, 128),
          txHash: params.txHash.slice(0, 128),
          fromAccount: 'MetaMask',
          toAccount: (params.routeLabel || 'ParaSwap DEX').slice(0, 32),
          fee: Math.max(0, params.feeAmount),
          status: 'COMPLETED',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        console.error('Failed to persist DEX swap log:', error);
      }
    },
    [firebaseUser]
  );

  const marginBorrow = useCallback(
    async (): Promise<boolean> => {
      pushToast({
        type: 'info',
        title: 'Treasury Protection Active',
        message: 'Synthetic margin borrowing is disabled. Trade real liquidity non-custodially via Web3 DEX Swap.',
      });
      return false;
    },
    [pushToast]
  );

  const marginRepay = useCallback(
    async (asset: string, amount: number): Promise<boolean> => {
      if (!firebaseUser || amount <= 0) return false;
      const uid = firebaseUser.uid;
      const txId = `rpy_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      try {
        await runTransaction(db, async (tx) => {
          const wRef = doc(db, 'users', uid, 'wallets', asset);
          const wSnap = await tx.get(wRef);
          if (!wSnap.exists()) throw new Error(`No ${asset} margin wallet`);
          const wb = wSnap.data() as WalletBalance;
          const repayAmt = Math.min(amount, wb.marginBorrowed + wb.marginInterest, wb.marginCollateral);
          if (repayAmt <= 0) throw new Error('Nothing to repay or insufficient collateral');

          const newDebt = Math.max(0, Number((wb.marginBorrowed - repayAmt).toFixed(8)));
          tx.update(wRef, {
            marginCollateral: Math.max(0, Number((wb.marginCollateral - repayAmt).toFixed(8))),
            marginBorrowed: newDebt,
            updatedAt: serverTimestamp(),
          });

          tx.set(doc(db, 'users', uid, 'transfers', txId), {
            userId: uid,
            type: 'REPAY',
            asset,
            toAsset: asset,
            amount: repayAmt,
            toAmount: repayAmt,
            network: 'CROSS_MARGIN',
            address: 'Margin Pool',
            txHash: txId,
            fromAccount: 'Cross Margin',
            toAccount: 'CryptoX Margin Pool',
            fee: 0,
            status: 'COMPLETED',
            createdAt: serverTimestamp(),
          });
        });
        pushToast({ type: 'success', title: 'Margin Debt Repaid', message: `Repaid ${amount} ${asset}.` });
        return true;
      } catch (error) {
        if (error instanceof Error && error.message.includes('Nothing to repay')) {
          pushToast({ type: 'error', title: 'Repay Failed', message: error.message });
          return false;
        }
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transfers/${txId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const updateSecurity = useCallback(
    async (patch: Partial<SecuritySettings>) => {
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      const ref = doc(db, 'users', uid, 'security', 'settings');
      try {
        await updateDoc(ref, {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        pushToast({ type: 'success', title: 'Security Updated', message: 'Your account protection settings are saved.' });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/security/settings`);
      }
    },
    [firebaseUser, pushToast]
  );

  const createApiKey = useCallback(
    async (label: string, permissions: string[], ipRestriction: string): Promise<string | null> => {
      if (!firebaseUser) return null;
      const uid = firebaseUser.uid;
      const keyId = `key_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const apiKey = `cx_${Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
      const secretKey = `cxsec_${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

      try {
        await setDoc(doc(db, 'users', uid, 'apiKeys', keyId), {
          userId: uid,
          label: label.slice(0, 64),
          apiKey,
          permissions: permissions.slice(0, 4),
          ipRestriction: ipRestriction.slice(0, 128),
          status: 'ACTIVE',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast({ type: 'success', title: 'API Key Created', message: `Key "${label}" is now active.` });
        return secretKey;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/apiKeys/${keyId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const revokeApiKey = useCallback(
    async (keyId: string) => {
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      try {
        await updateDoc(doc(db, 'users', uid, 'apiKeys', keyId), {
          status: 'REVOKED',
          updatedAt: serverTimestamp(),
        });
        pushToast({ type: 'info', title: 'API Key Revoked' });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/apiKeys/${keyId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const deleteApiKey = useCallback(
    async (keyId: string) => {
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      try {
        await deleteDoc(doc(db, 'users', uid, 'apiKeys', keyId));
        pushToast({ type: 'info', title: 'API Key Deleted' });
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}/apiKeys/${keyId}`);
      }
    },
    [firebaseUser, pushToast]
  );

  const submitKyc = useCallback(
    async (params: {
      fullName: string;
      dateOfBirth: string;
      nationality: string;
      country: string;
      documentType: KycDocumentType;
      documentNumber: string;
      addressLine: string;
      city: string;
      postalCode: string;
      tier: 'Verified' | 'Verified Plus';
    }): Promise<boolean> => {
      if (!firebaseUser) return false;
      const uid = firebaseUser.uid;
      const fullName = params.fullName.trim().slice(0, 100);
      const dob = params.dateOfBirth.trim().slice(0, 16);
      const nationality = params.nationality.trim().slice(0, 64);
      const country = params.country.trim().slice(0, 64);
      const addressLine = params.addressLine.trim().slice(0, 160);
      const city = params.city.trim().slice(0, 64);
      const postalCode = params.postalCode.trim().slice(0, 24);
      const rawDoc = params.documentNumber.trim().replace(/\s+/g, '');

      if (
        fullName.length < 2 ||
        dob.length < 8 ||
        nationality.length < 2 ||
        country.length < 2 ||
        rawDoc.length < 4 ||
        addressLine.length < 4 ||
        city.length < 2 ||
        postalCode.length < 2
      ) {
        pushToast({
          type: 'error',
          title: 'Incomplete KYC Form',
          message: 'Please fill in all required identity, document, and residential address fields.',
        });
        return false;
      }

      const dobDate = new Date(dob);
      const ageMs = Date.now() - dobDate.getTime();
      const ageYears = ageMs / (365.25 * 24 * 60 * 60 * 1000);
      if (Number.isNaN(dobDate.getTime()) || ageYears < 18) {
        pushToast({
          type: 'error',
          title: 'Age Requirement',
          message: 'You must be at least 18 years old to open a verified CryptoX exchange account.',
        });
        return false;
      }

      const maskLen = Math.min(12, Math.max(2, rawDoc.length - 4));
      const documentNumberMasked = `${'*'.repeat(maskLen)}${rawDoc.slice(-4)}`.slice(0, 32);

      try {
        await runTransaction(db, async (tx) => {
          const kycRef = doc(db, 'users', uid, 'kyc', 'profile');
          const userRef = doc(db, 'users', uid);
          const kycSnap = await tx.get(kycRef);

          if (kycSnap.exists()) {
            tx.update(kycRef, {
              fullName,
              dateOfBirth: dob,
              nationality,
              country,
              documentType: params.documentType,
              documentNumberMasked,
              addressLine,
              city,
              postalCode,
              tier: params.tier,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(kycRef, {
              userId: uid,
              fullName,
              dateOfBirth: dob,
              nationality,
              country,
              documentType: params.documentType,
              documentNumberMasked,
              addressLine,
              city,
              postalCode,
              tier: params.tier,
              status: 'VERIFIED',
              submittedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          tx.update(userRef, {
            displayName: fullName.slice(0, 80),
            country,
            kycStatus: params.tier,
            updatedAt: serverTimestamp(),
          });
        });

        pushToast({
          type: 'success',
          title: 'KYC Verification Approved',
          message: `Account status upgraded to ${params.tier}. Spot, Margin & Withdrawals unlocked.`,
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/kyc/profile`);
      }
    },
    [firebaseUser, pushToast]
  );

  const activeTicker = useMemo(
    () => tickers.find((t) => t.symbol === activePair) ?? tickers[0],
    [tickers, activePair]
  );

  const { spotEquityUsd, marginEquityUsd, marginDebtUsd, marginLevel, fundingEquityUsd, totalEquityUsd } = useMemo(() => {
    let spot = 0;
    let margin = 0;
    let debt = 0;
    let funding = 0;
    for (const w of wallets) {
      const px = getAssetUsdPrice(w.asset, tickers);
      spot += (w.spotAvailable + w.spotLocked) * px;
      margin += w.marginCollateral * px;
      debt += (w.marginBorrowed + w.marginInterest) * px;
      funding += w.fundingAvailable * px;
    }
    const level = debt > 0 ? margin / debt : 999;
    return {
      spotEquityUsd: spot,
      marginEquityUsd: margin,
      marginDebtUsd: debt,
      marginLevel: level,
      fundingEquityUsd: funding,
      totalEquityUsd: spot + Math.max(0, margin - debt) + funding,
    };
  }, [wallets, tickers]);

  const value: ExchangeContextValue = {
    route,
    navigate,
    theme,
    toggleTheme,
    activePair,
    setActivePair,
    activeTradeMode,
    setActiveTradeMode,
    chartInterval,
    setChartInterval,
    favorites,
    toggleFavorite,
    tickers,
    activeTicker,
    orderBook,
    marketTrades,
    candles,
    news,
    wsConnected,
    clickedPrice,
    setClickedPrice,
    firebaseUser,
    authLoading,
    isAdmin,
    custodyConfig,
    userProfile,
    kycProfile,
    wallets,
    orders,
    userTrades,
    transfers,
    withdrawalRequests,
    securitySettings,
    apiKeys,
    totalEquityUsd,
    spotEquityUsd,
    marginEquityUsd,
    marginDebtUsd,
    marginLevel,
    fundingEquityUsd,
    login,
    loginWithEmail,
    registerWithEmailAccount,
    resetPasswordForEmail,
    resendVerification,
    refreshVerificationStatus,
    logout,
    priceAlerts,
    addPriceAlert,
    removePriceAlert,
    togglePriceAlert,
    placeOrder,
    cancelOrder,
    cancelAllOrders,
    transferFunds,
    verifyAndCreditDeposit,
    saveCustodyConfig,
    withdrawCrypto,
    completeWithdrawalRequest,
    rejectWithdrawalRequest,
    convertCrypto,
    recordDexSwap,
    marginBorrow,
    marginRepay,
    updateSecurity,
    createApiKey,
    revokeApiKey,
    deleteApiKey,
    submitKyc,
    searchOpen,
    setSearchOpen,
    toasts,
    pushToast,
    dismissToast,
  };

  return <ExchangeContext.Provider value={value}>{children}</ExchangeContext.Provider>;
};

export function useExchange(): ExchangeContextValue {
  const ctx = useContext(ExchangeContext);
  if (!ctx) throw new Error('useExchange must be used within ExchangeProvider');
  return ctx;
}
