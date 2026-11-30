import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, Star } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { formatCompactUsd, formatPrice } from '../lib/formatters';

export const MarketsPage: React.FC = () => {
  const { tickers, favorites, toggleFavorite, navigate } = useExchange();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'volume' | 'price' | 'change'>('volume');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const hotCoins = useMemo(() => tickers.slice(0, 3), [tickers]);
  const topGainers = useMemo(
    () => [...tickers].sort((a, b) => b.changePercent24h - a.changePercent24h).slice(0, 3),
    [tickers]
  );
  const topVolume = useMemo(
    () => [...tickers].sort((a, b) => b.quoteVolume24h - a.quoteVolume24h).slice(0, 3),
    [tickers]
  );
  const newListings = useMemo(() => tickers.filter((t) => t.isNew).slice(0, 3), [tickers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickers
      .filter((t) => {
        if (category === 'Favorites' && !favorites.includes(t.symbol)) return false;
        if (category !== 'All' && category !== 'Favorites' && t.category !== category) return false;
        if (q && !t.symbol.toLowerCase().includes(q) && !t.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const valA = sortBy === 'price' ? a.price : sortBy === 'change' ? a.changePercent24h : a.quoteVolume24h;
        const valB = sortBy === 'price' ? b.price : sortBy === 'change' ? b.changePercent24h : b.quoteVolume24h;
        return sortDir === 'desc' ? valB - valA : valA - valB;
      });
  }, [tickers, favorites, category, search, sortBy, sortDir]);

  const toggleSort = (col: 'volume' | 'price' | 'change') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const categories = ['All', 'Favorites', 'Layer 1', 'DeFi', 'Layer 2', 'Payments', 'Meme'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-10 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Markets Overview</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time spot &amp; margin trading pairs powered by CryptoX high-liquidity matching
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Coin Name or Pair"
            className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] text-xs focus:outline-none focus:border-[#38BDF8]"
          />
        </div>
      </div>

      {/* 4 Highlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { title: 'Hot Coins', list: hotCoins },
          { title: 'New Listings', list: newListings },
          { title: 'Top Gainer', list: topGainers },
          { title: 'Top Volume', list: topVolume },
        ].map((box) => (
          <div
            key={box.title}
            className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{box.title}</div>
            <div className="space-y-2">
              {box.list.map((t) => (
                <button
                  key={t.symbol}
                  onClick={() => navigate('/trade', { pair: t.symbol, mode: 'spot' })}
                  className="w-full flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-[#162032]/60 p-1 rounded transition-colors"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <CoinIcon asset={t.baseAsset} size={18} />
                    {t.baseAsset}
                  </span>
                  <span className="font-mono tabular-nums">${formatPrice(t.price, t.tickSize)}</span>
                  <span className={`font-mono tabular-nums ${t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                    {t.changePercent24h >= 0 ? '+' : ''}
                    {t.changePercent24h.toFixed(2)}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              category === cat
                ? 'bg-[#22D3EE] text-[#04131D]'
                : 'bg-slate-100 dark:bg-[#0F1624] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Markets Table */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-medium">Name</th>
              <th className="py-3 px-4 font-medium text-right">
                <button onClick={() => toggleSort('price')} className="inline-flex items-center gap-1 hover:text-[#E2E8F0]">
                  Price <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium text-right">
                <button onClick={() => toggleSort('change')} className="inline-flex items-center gap-1 hover:text-[#E2E8F0]">
                  24h Change <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium text-right">24h High / 24h Low</th>
              <th className="py-3 px-4 font-medium text-right">
                <button onClick={() => toggleSort('volume')} className="inline-flex items-center gap-1 hover:text-[#E2E8F0]">
                  24h Volume <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50">
            {filtered.map((t) => {
              const isFav = favorites.includes(t.symbol);
              return (
                <tr key={t.symbol} className="hover:bg-slate-50 dark:hover:bg-[#162032]/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleFavorite(t.symbol)}
                        className={isFav ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-slate-500 dark:text-slate-400 hover:text-[#0284C7] dark:hover:text-[#38BDF8]'}
                        aria-label={`Favorite ${t.symbol}`}
                      >
                        <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <CoinIcon asset={t.baseAsset} size={24} />
                      <div>
                        <div className="font-bold text-sm">{t.symbol}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.name} · {t.leverageMax}x
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-sm">
                    ${formatPrice(t.price, t.tickSize)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                      t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                    }`}
                  >
                    {t.changePercent24h >= 0 ? '+' : ''}
                    {t.changePercent24h.toFixed(2)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatPrice(t.high24h, t.tickSize)} / {formatPrice(t.low24h, t.tickSize)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatCompactUsd(t.quoteVolume24h)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        onClick={() => navigate('/trade', { pair: t.symbol, mode: 'spot' })}
                        className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                      >
                        Spot
                      </button>
                      <button
                        onClick={() => navigate('/trade', { pair: t.symbol, mode: 'cross' })}
                        className="font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]"
                      >
                        Margin
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
