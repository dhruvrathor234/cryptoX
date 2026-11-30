import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { formatAmount, formatPrice } from '../lib/formatters';

export const OrderBook: React.FC = () => {
  const { orderBook, activeTicker, setClickedPrice } = useExchange();
  const [viewMode, setViewMode] = useState<'both' | 'bids' | 'asks'>('both');
  const [grouping, setGrouping] = useState<number>(1);
  const prevPriceRef = React.useRef<number>(0);

  const priceDirection = useMemo(() => {
    const p = activeTicker?.price ?? 0;
    const dir = p >= prevPriceRef.current ? 'up' : 'down';
    prevPriceRef.current = p;
    return dir;
  }, [activeTicker?.price]);

  const tickSize = activeTicker?.tickSize ?? 0.01;
  const effectiveTick = tickSize * grouping;

  const asks = useMemo(() => {
    if (!orderBook) return [];
    const sliceCount = viewMode === 'asks' ? 22 : 12;
    return orderBook.asks.slice(0, sliceCount).reverse();
  }, [orderBook, viewMode]);

  const bids = useMemo(() => {
    if (!orderBook) return [];
    const sliceCount = viewMode === 'bids' ? 22 : 12;
    return orderBook.bids.slice(0, sliceCount);
  }, [orderBook, viewMode]);

  const maxAskTotal = useMemo(() => Math.max(...asks.map((a) => a.total), 0.0001), [asks]);
  const maxBidTotal = useMemo(() => Math.max(...bids.map((b) => b.total), 0.0001), [bids]);

  return (
    <div className="flex flex-col bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 h-10 border-b border-slate-200 dark:border-[#1E293B] shrink-0">
        <span className="text-xs font-semibold text-slate-900 dark:text-[#E2E8F0]">Order Book</span>
        <div className="flex items-center gap-1.5">
          {/* View Mode Icons */}
          <button
            onClick={() => setViewMode('both')}
            title="Show Bids & Asks"
            className={`p-1 rounded ${viewMode === 'both' ? 'bg-slate-200 dark:bg-[#162032]' : 'opacity-60 hover:opacity-100'}`}
          >
            <span className="flex flex-col gap-0.5 w-3">
              <span className="h-1 bg-[#F43F5E] rounded-xs" />
              <span className="h-1 bg-[#10B981] rounded-xs" />
            </span>
          </button>
          <button
            onClick={() => setViewMode('bids')}
            title="Buy Orders Only"
            className={`p-1 rounded ${viewMode === 'bids' ? 'bg-slate-200 dark:bg-[#162032]' : 'opacity-60 hover:opacity-100'}`}
          >
            <span className="flex flex-col gap-0.5 w-3">
              <span className="h-1 bg-[#10B981] rounded-xs" />
              <span className="h-1 bg-[#10B981] rounded-xs" />
            </span>
          </button>
          <button
            onClick={() => setViewMode('asks')}
            title="Sell Orders Only"
            className={`p-1 rounded ${viewMode === 'asks' ? 'bg-slate-200 dark:bg-[#162032]' : 'opacity-60 hover:opacity-100'}`}
          >
            <span className="flex flex-col gap-0.5 w-3">
              <span className="h-1 bg-[#F43F5E] rounded-xs" />
              <span className="h-1 bg-[#F43F5E] rounded-xs" />
            </span>
          </button>

          <select
            value={grouping}
            onChange={(e) => setGrouping(Number(e.target.value))}
            aria-label="Tick size grouping"
            className="ml-1 bg-slate-100 dark:bg-[#162032] text-[11px] font-mono rounded px-1.5 py-0.5 text-slate-900 dark:text-[#E2E8F0] focus:outline-none"
          >
            <option value={1}>{tickSize}</option>
            <option value={10}>{Number((tickSize * 10).toFixed(8))}</option>
            <option value={100}>{Number((tickSize * 100).toFixed(8))}</option>
          </select>
        </div>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-3 px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
        <span>Price ({activeTicker?.quoteAsset || 'USDT'})</span>
        <span className="text-right">Amount ({activeTicker?.baseAsset || 'BTC'})</span>
        <span className="text-right">Total</span>
      </div>

      {/* Asks List */}
      {viewMode !== 'bids' && (
        <div className="flex-1 overflow-hidden flex flex-col justify-end">
          {asks.map((ask, idx) => {
            const pct = Math.min(100, (ask.total / maxAskTotal) * 100);
            const rowTotal = ask.price * ask.amount;
            return (
              <button
                key={`ask-${idx}`}
                onClick={() => setClickedPrice(ask.price)}
                className="relative grid grid-cols-3 px-3 py-[3px] text-[11px] font-mono tabular-nums hover:bg-slate-100 dark:hover:bg-[#162032]/60 text-left w-full"
              >
                <span
                  className="absolute right-0 top-0 bottom-0 bg-[#F43F5E]/12 pointer-events-none"
                  style={{ width: `${pct}%` }}
                />
                <span className="relative z-10 text-[#F43F5E] font-medium">
                  {formatPrice(ask.price, effectiveTick)}
                </span>
                <span className="relative z-10 text-right text-slate-900 dark:text-[#E2E8F0]">
                  {formatAmount(ask.amount, 5)}
                </span>
                <span className="relative z-10 text-right text-slate-500 dark:text-slate-400">
                  {rowTotal >= 1000 ? `${(rowTotal / 1000).toFixed(2)}K` : rowTotal.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Mid Spread / Last Price Bar */}
      <div className="flex items-center justify-between px-3 py-2 border-y border-slate-100 dark:border-[#1E293B]/70 bg-slate-50/60 dark:bg-[#0F1624]/50 shrink-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-base font-bold font-mono tabular-nums ${
              priceDirection === 'up' ? 'text-[#10B981]' : 'text-[#F43F5E]'
            }`}
          >
            {activeTicker ? formatPrice(activeTicker.price, tickSize) : '—'}
          </span>
          {priceDirection === 'up' ? (
            <ArrowUp className="w-3.5 h-3.5 text-[#10B981]" />
          ) : (
            <ArrowDown className="w-3.5 h-3.5 text-[#F43F5E]" />
          )}
        </div>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          ${activeTicker ? formatPrice(activeTicker.price, tickSize) : '—'}
        </span>
      </div>

      {/* Bids List */}
      {viewMode !== 'asks' && (
        <div className="flex-1 overflow-hidden">
          {bids.map((bid, idx) => {
            const pct = Math.min(100, (bid.total / maxBidTotal) * 100);
            const rowTotal = bid.price * bid.amount;
            return (
              <button
                key={`bid-${idx}`}
                onClick={() => setClickedPrice(bid.price)}
                className="relative grid grid-cols-3 px-3 py-[3px] text-[11px] font-mono tabular-nums hover:bg-slate-100 dark:hover:bg-[#162032]/60 text-left w-full"
              >
                <span
                  className="absolute right-0 top-0 bottom-0 bg-[#10B981]/12 pointer-events-none"
                  style={{ width: `${pct}%` }}
                />
                <span className="relative z-10 text-[#10B981] font-medium">
                  {formatPrice(bid.price, effectiveTick)}
                </span>
                <span className="relative z-10 text-right text-slate-900 dark:text-[#E2E8F0]">
                  {formatAmount(bid.amount, 5)}
                </span>
                <span className="relative z-10 text-right text-slate-500 dark:text-slate-400">
                  {rowTotal >= 1000 ? `${(rowTotal / 1000).toFixed(2)}K` : rowTotal.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
