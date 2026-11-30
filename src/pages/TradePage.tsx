import React, { useMemo, useState } from 'react';
import { Bell, ChevronDown, Search, Star } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { OrderBook } from '../components/OrderBook';
import { TradingChart } from '../components/TradingChart';
import { OrderEntryPanel } from '../components/OrderEntryPanel';
import { OpenOrdersPanel } from '../components/OpenOrdersPanel';
import { formatAmount, formatCompactUsd, formatPrice, formatRawPrice } from '../lib/formatters';

export const TradePage: React.FC = () => {
  const {
    tickers,
    activeTicker,
    setActivePair,
    marketTrades,
    favorites,
    toggleFavorite,
    addPriceAlert,
  } = useExchange();

  const [pairSearch, setPairSearch] = useState('');
  const [quoteTab, setQuoteTab] = useState<'ALL' | 'FAV' | 'USDT' | 'USDC' | 'BTC'>('ALL');
  const [tradesTab, setTradesTab] = useState<'market' | 'movers'>('market');
  const [pairDropdownOpen, setPairDropdownOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertCond, setAlertCond] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertTarget, setAlertTarget] = useState('');

  const filteredPairs = useMemo(() => {
    const q = pairSearch.trim().toLowerCase();
    return tickers.filter((t) => {
      if (quoteTab === 'FAV' && !favorites.includes(t.symbol)) return false;
      if (quoteTab !== 'ALL' && quoteTab !== 'FAV' && t.quoteAsset !== quoteTab) return false;
      if (q && !t.symbol.toLowerCase().includes(q) && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tickers, favorites, quoteTab, pairSearch]);

  const topMovers = useMemo(
    () => [...tickers].sort((a, b) => Math.abs(b.changePercent24h) - Math.abs(a.changePercent24h)).slice(0, 10),
    [tickers]
  );

  const tickSize = activeTicker?.tickSize ?? 0.01;

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#05080F] min-h-[calc(100vh-4rem)] p-1.5 space-y-1.5">
      {/* Top Pair Ticker Bar */}
      <div className="bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm px-4 py-2 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          {/* Active Pair Selector */}
          <div className="relative">
            <button
              onClick={() => setPairDropdownOpen((o) => !o)}
              className="flex items-center gap-2.5 text-left"
            >
              <CoinIcon asset={activeTicker?.baseAsset || 'BTC'} size={26} />
              <div>
                <div className="flex items-center gap-1 font-bold text-base">
                  <span>{activeTicker?.symbol || 'BTC/USDT'}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{activeTicker?.name || 'Bitcoin'} Price</div>
              </div>
            </button>

            {pairDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-80 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-2xl p-3 z-50 space-y-2">
                <input
                  autoFocus
                  value={pairSearch}
                  onChange={(e) => setPairSearch(e.target.value)}
                  placeholder="Search pair..."
                  className="w-full h-8 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs focus:outline-none"
                />
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E293B]/50">
                  {filteredPairs.map((t) => (
                    <button
                      key={t.symbol}
                      onClick={() => {
                        setActivePair(t.symbol);
                        setPairDropdownOpen(false);
                      }}
                      className="w-full py-2 px-1.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-[#162032]"
                    >
                      <span className="font-semibold">{t.symbol}</span>
                      <span className="font-mono tabular-nums">{formatPrice(t.price, t.tickSize)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Price & Stats */}
          {activeTicker && (
            <>
              <div className="font-mono tabular-nums">
                <div
                  className={`text-lg font-bold ${
                    activeTicker.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                  }`}
                >
                  {formatPrice(activeTicker.price, tickSize)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">${formatPrice(activeTicker.price, tickSize)}</div>
              </div>

              <div className="text-xs font-mono tabular-nums">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">24h Change</div>
                <div className={activeTicker.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}>
                  {activeTicker.change24h >= 0 ? '+' : ''}
                  {formatPrice(activeTicker.change24h, tickSize)} ({activeTicker.changePercent24h >= 0 ? '+' : ''}
                  {activeTicker.changePercent24h.toFixed(2)}%)
                </div>
              </div>

              <div className="hidden sm:block text-xs font-mono tabular-nums">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">24h High</div>
                <div>{formatPrice(activeTicker.high24h, tickSize)}</div>
              </div>

              <div className="hidden sm:block text-xs font-mono tabular-nums">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">24h Low</div>
                <div>{formatPrice(activeTicker.low24h, tickSize)}</div>
              </div>

              <div className="hidden md:block text-xs font-mono tabular-nums">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">24h Vol({activeTicker.baseAsset})</div>
                <div>{formatAmount(activeTicker.volume24h, 2)}</div>
              </div>

              <div className="hidden lg:block text-xs font-mono tabular-nums">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">24h Vol({activeTicker.quoteAsset})</div>
                <div>{formatCompactUsd(activeTicker.quoteVolume24h)}</div>
              </div>
            </>
          )}
        </div>

        {/* Right Side: Quick Price Alert & Pair Tags */}
        {activeTicker && (
          <div className="flex items-center gap-3 relative">
            <span className="hidden xl:inline text-[11px] text-slate-500 dark:text-slate-400">
              {activeTicker.tags.join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => {
                setAlertTarget(formatRawPrice(activeTicker.price, tickSize));
                setAlertOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Alert</span>
            </button>

            {alertOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-2xl p-3.5 z-50 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Price Alert · {activeTicker.symbol}</span>
                  <button
                    type="button"
                    onClick={() => setAlertOpen(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-[#E2E8F0]"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={alertCond}
                    onChange={(e) => setAlertCond(e.target.value as 'ABOVE' | 'BELOW')}
                    className="col-span-1 h-8 px-2 rounded bg-slate-100 dark:bg-[#162032] text-xs font-semibold focus:outline-none"
                  >
                    <option value="ABOVE">≥</option>
                    <option value="BELOW">≤</option>
                  </select>
                  <input
                    type="number"
                    step="any"
                    value={alertTarget}
                    onChange={(e) => setAlertTarget(e.target.value)}
                    className="col-span-2 h-8 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs font-mono focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const px = parseFloat(alertTarget);
                    if (!Number.isFinite(px) || px <= 0) return;
                    addPriceAlert(activeTicker.symbol, alertCond, px);
                    setAlertOpen(false);
                  }}
                  className="w-full h-8 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold cursor-pointer"
                >
                  Arm Price Alert
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main 3-Column Trading Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-1.5">
        {/* Left: Order Book */}
        <div className="lg:col-span-3 xl:col-span-2 min-h-[540px] lg:h-[790px]">
          <OrderBook />
        </div>

        {/* Center: TradingView Chart + Spot/Margin Order Entry */}
        <div className="lg:col-span-6 xl:col-span-7 flex flex-col gap-1.5">
          <TradingChart />
          <OrderEntryPanel />
        </div>

        {/* Right: Pair Switcher + Market Trades Tape */}
        <div className="lg:col-span-3 xl:col-span-3 flex flex-col gap-1.5 lg:h-[790px]">
          {/* Market Pairs Switcher */}
          <div className="bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm flex flex-col h-[380px] overflow-hidden">
            <div className="p-2.5 border-b border-slate-200 dark:border-[#1E293B] space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={pairSearch}
                  onChange={(e) => setPairSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full h-7 pl-8 pr-2 rounded bg-slate-100 dark:bg-[#162032] text-xs focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {(['ALL', 'FAV', 'USDT', 'USDC', 'BTC'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setQuoteTab(tab)}
                    className={
                      quoteTab === tab
                        ? 'text-[#0284C7] dark:text-[#38BDF8]'
                        : 'hover:text-slate-900 dark:hover:text-[#E2E8F0]'
                    }
                  >
                    {tab === 'FAV' ? '★' : tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
              <span>Pair</span>
              <span className="text-right">Last Price</span>
              <span className="text-right">24h Chg</span>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredPairs.map((t) => {
                const isFav = favorites.includes(t.symbol);
                const isActive = t.symbol === activeTicker?.symbol;
                return (
                  <div
                    key={t.symbol}
                    onClick={() => setActivePair(t.symbol)}
                    className={`grid grid-cols-3 items-center px-3 py-1.5 text-[11px] cursor-pointer hover:bg-slate-100 dark:hover:bg-[#162032]/60 ${
                      isActive ? 'bg-slate-100 dark:bg-[#162032]/70' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(t.symbol);
                        }}
                        className={isFav ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-slate-500 dark:text-slate-400'}
                      >
                        <Star className="w-3 h-3" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <span className="font-semibold truncate">{t.symbol}</span>
                    </div>
                    <span className="text-right font-mono tabular-nums">{formatPrice(t.price, t.tickSize)}</span>
                    <span
                      className={`text-right font-mono tabular-nums ${
                        t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                      }`}
                    >
                      {t.changePercent24h >= 0 ? '+' : ''}
                      {t.changePercent24h.toFixed(2)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Market Trades & Top Movers */}
          <div className="bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm flex flex-col flex-1 min-h-[260px] overflow-hidden">
            <div className="flex items-center gap-5 px-3 h-9 border-b border-slate-200 dark:border-[#1E293B] text-xs font-semibold shrink-0">
              <button
                onClick={() => setTradesTab('market')}
                className={`py-2 border-b-2 ${
                  tradesTab === 'market'
                    ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                Market Trades
              </button>
              <button
                onClick={() => setTradesTab('movers')}
                className={`py-2 border-b-2 ${
                  tradesTab === 'movers'
                    ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                Top Movers
              </button>
            </div>

            {tradesTab === 'market' ? (
              <>
                <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                  <span>Price ({activeTicker?.quoteAsset || 'USDT'})</span>
                  <span className="text-right">Amount ({activeTicker?.baseAsset || 'BTC'})</span>
                  <span className="text-right">Time</span>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {marketTrades.slice(0, 30).map((tr) => (
                    <div
                      key={tr.id}
                      className="grid grid-cols-3 px-3 py-[3px] text-[11px] font-mono tabular-nums"
                    >
                      <span className={tr.isBuyerMaker ? 'text-[#F43F5E]' : 'text-[#10B981]'}>
                        {formatPrice(tr.price, tickSize)}
                      </span>
                      <span className="text-right text-slate-900 dark:text-[#E2E8F0]">
                        {formatAmount(tr.amount, 5)}
                      </span>
                      <span className="text-right text-slate-500 dark:text-slate-400">
                        {new Date(tr.time).toTimeString().slice(0, 8)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E293B]/50">
                {topMovers.map((t) => (
                  <button
                    key={t.symbol}
                    onClick={() => setActivePair(t.symbol)}
                    className="w-full px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-[#162032]/60"
                  >
                    <span className="font-semibold">{t.symbol}</span>
                    <span className={`font-mono tabular-nums font-semibold ${t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                      {t.changePercent24h >= 0 ? '+' : ''}
                      {t.changePercent24h.toFixed(2)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Open Orders & Holdings */}
      <OpenOrdersPanel />
    </div>
  );
};
