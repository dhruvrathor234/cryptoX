import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  HistogramSeries,
  IChartApi,
  ISeriesApi,
  LineSeries,
  UTCTimestamp,
} from 'lightweight-charts';
import { BarChart2, Layers, Maximize2, Minimize2 } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { formatAmount, formatCompactUsd, formatPrice } from '../lib/formatters';

const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];

function computeSMA(bars: { time: number; close: number }[], period: number) {
  const out: { time: UTCTimestamp; value: number }[] = [];
  let sum = 0;
  for (let i = 0; i < bars.length; i++) {
    sum += bars[i].close;
    if (i >= period) sum -= bars[i - period].close;
    if (i >= period - 1) {
      out.push({ time: bars[i].time as UTCTimestamp, value: sum / period });
    }
  }
  return out;
}

export const TradingChart: React.FC = () => {
  const {
    theme,
    candles,
    activeTicker,
    orderBook,
    chartInterval,
    setChartInterval,
  } = useExchange();

  const [activeTab, setActiveTab] = useState<'chart' | 'depth' | 'info'>('chart');
  const [showMA, setShowMA] = useState(true);
  const [showVol, setShowVol] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [hoveredBar, setHoveredBar] = useState<{
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    ma7?: number;
    ma25?: number;
    ma99?: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const ma7SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ma25SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ma99SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const lastPairRef = useRef<string>('');
  const lastIntervalRef = useRef<string>('');

  const tickSize = activeTicker?.tickSize ?? 0.01;
  const priceDecimals = useMemo(() => {
    if (tickSize >= 1) return 0;
    const str = tickSize.toString();
    if (str.includes('e-')) return Math.min(8, parseInt(str.split('e-')[1], 10));
    if (str.includes('.')) return Math.min(8, str.split('.')[1].length);
    return 2;
  }, [tickSize]);

  // Create & teardown TradingView Lightweight Chart
  useEffect(() => {
    if (activeTab !== 'chart' || !containerRef.current) return;
    const el = containerRef.current;
    const isDark = theme === 'dark';

    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#080C14' : '#FFFFFF' },
        textColor: isDark ? '#64748B' : '#474D57',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? '#1E293B' : '#E2E8F0', style: 1 },
        horzLines: { color: isDark ? '#1E293B' : '#E2E8F0', style: 1 },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#64748B', width: 1, style: 2, labelBackgroundColor: '#1E293B' },
        horzLine: { color: '#64748B', width: 1, style: 2, labelBackgroundColor: '#1E293B' },
      },
      rightPriceScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        scaleMargins: { top: 0.1, bottom: 0.24 },
      },
      timeScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10B981',
      downColor: '#F43F5E',
      borderVisible: false,
      wickUpColor: '#10B981',
      wickDownColor: '#F43F5E',
      priceFormat: {
        type: 'price',
        precision: priceDecimals,
        minMove: tickSize,
      },
    });

    const volSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    const ma7Series = chart.addSeries(LineSeries, {
      color: '#38BDF8',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const ma25Series = chart.addSeries(LineSeries, {
      color: '#E040FB',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const ma99Series = chart.addSeries(LineSeries, {
      color: '#38BDF8',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHoveredBar(null);
        return;
      }
      const cData = param.seriesData.get(candleSeries) as
        | { open: number; high: number; low: number; close: number }
        | undefined;
      const vData = param.seriesData.get(volSeries) as { value: number } | undefined;
      const m7 = param.seriesData.get(ma7Series) as { value: number } | undefined;
      const m25 = param.seriesData.get(ma25Series) as { value: number } | undefined;
      const m99 = param.seriesData.get(ma99Series) as { value: number } | undefined;
      if (cData) {
        setHoveredBar({
          open: cData.open,
          high: cData.high,
          low: cData.low,
          close: cData.close,
          volume: vData?.value ?? 0,
          ma7: m7?.value,
          ma25: m25?.value,
          ma99: m99?.value,
        });
      }
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volSeriesRef.current = volSeries;
    ma7SeriesRef.current = ma7Series;
    ma25SeriesRef.current = ma25Series;
    ma99SeriesRef.current = ma99Series;
    lastPairRef.current = '';

    const ro = new ResizeObserver(() => {
      if (!containerRef.current || !chartRef.current) return;
      chartRef.current.applyOptions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volSeriesRef.current = null;
      ma7SeriesRef.current = null;
      ma25SeriesRef.current = null;
      ma99SeriesRef.current = null;
    };
  }, [activeTab, theme, priceDecimals, tickSize, expanded]);

  // Feed candlestick, volume, and MA series data cleanly
  useEffect(() => {
    if (activeTab !== 'chart' || candles.length === 0) return;
    const cs = candleSeriesRef.current;
    const vs = volSeriesRef.current;
    const m7 = ma7SeriesRef.current;
    const m25 = ma25SeriesRef.current;
    const m99 = ma99SeriesRef.current;
    if (!cs || !vs || !m7 || !m25 || !m99) return;

    const candleData = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    const volData = showVol
      ? candles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(14, 203, 129, 0.35)' : 'rgba(246, 70, 93, 0.35)',
        }))
      : [];

    cs.setData(candleData);
    vs.setData(volData);

    if (showMA) {
      m7.setData(computeSMA(candles, 7));
      m25.setData(computeSMA(candles, 25));
      m99.setData(computeSMA(candles, 99));
    } else {
      m7.setData([]);
      m25.setData([]);
      m99.setData([]);
    }

    const pairKey = activeTicker?.symbol || '';
    if (lastPairRef.current !== pairKey || lastIntervalRef.current !== chartInterval) {
      lastPairRef.current = pairKey;
      lastIntervalRef.current = chartInterval;
      chartRef.current?.timeScale().fitContent();
    }
  }, [candles, activeTab, showMA, showVol, activeTicker?.symbol, chartInterval]);

  const latestBar = candles[candles.length - 1];
  const displayBar = hoveredBar || (latestBar ? { ...latestBar, ma7: undefined, ma25: undefined, ma99: undefined } : null);

  return (
    <div
      className={`flex flex-col bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm overflow-hidden ${
        expanded ? 'fixed inset-3 z-50 shadow-2xl' : 'h-[430px] lg:h-[470px]'
      }`}
    >
      {/* Top Tabs: Chart | Depth | Info */}
      <div className="flex items-center justify-between px-3 h-10 border-b border-slate-200 dark:border-[#1E293B] shrink-0">
        <div className="flex items-center gap-5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('chart')}
            className={`py-2.5 border-b-2 transition-colors ${
              activeTab === 'chart'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Chart
          </button>
          <button
            onClick={() => setActiveTab('depth')}
            className={`py-2.5 border-b-2 transition-colors ${
              activeTab === 'depth'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Depth
          </button>
          <button
            onClick={() => setActiveTab('info')}
            className={`py-2.5 border-b-2 transition-colors ${
              activeTab === 'info'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Info
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMA((v) => !v)}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              showMA
                ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
            }`}
          >
            MA
          </button>
          <button
            onClick={() => setShowVol((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              showVol
                ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
            }`}
          >
            <BarChart2 className="w-3 h-3" />
            VOL
          </button>
          <button
            onClick={() => setExpanded((e) => !e)}
            className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]"
            title={expanded ? 'Exit Fullscreen' : 'Expand Chart'}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Timeframes Toolbar */}
      {activeTab === 'chart' && (
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 dark:border-[#1E293B]/70 text-[11px] shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1">
            <span className="text-slate-500 dark:text-slate-400 mr-1.5">Time</span>
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setChartInterval(tf)}
                className={`px-2 py-0.5 rounded font-medium whitespace-nowrap transition-colors ${
                  chartInterval === tf
                    ? 'bg-slate-200 dark:bg-[#162032] text-slate-900 dark:text-[#38BDF8]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Layers className="w-3.5 h-3.5" />
            <span>CryptoX Engine</span>
          </div>
        </div>
      )}

      {/* Main Chart / Depth / Info Body */}
      {activeTab === 'chart' && (
        <div className="relative flex-1 min-h-0 w-full">
          {displayBar && (
            <div className="absolute top-2 left-3 z-10 pointer-events-none flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums bg-white/80 dark:bg-[#080C14]/80 px-1.5 py-0.5 rounded">
              <span className="text-slate-500 dark:text-slate-400">
                O <span className={displayBar.close >= displayBar.open ? 'text-[#10B981]' : 'text-[#F43F5E]'}>{formatPrice(displayBar.open, tickSize)}</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                H <span className={displayBar.close >= displayBar.open ? 'text-[#10B981]' : 'text-[#F43F5E]'}>{formatPrice(displayBar.high, tickSize)}</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                L <span className={displayBar.close >= displayBar.open ? 'text-[#10B981]' : 'text-[#F43F5E]'}>{formatPrice(displayBar.low, tickSize)}</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                C <span className={displayBar.close >= displayBar.open ? 'text-[#10B981]' : 'text-[#F43F5E]'}>{formatPrice(displayBar.close, tickSize)}</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                VOL <span className="text-slate-900 dark:text-[#E2E8F0]">{formatAmount(displayBar.volume, 2)}</span>
              </span>
              {showMA && displayBar.ma7 !== undefined && (
                <span className="text-[#0284C7] dark:text-[#38BDF8]">MA(7) {formatPrice(displayBar.ma7, tickSize)}</span>
              )}
              {showMA && displayBar.ma25 !== undefined && (
                <span className="text-[#E040FB]">MA(25) {formatPrice(displayBar.ma25, tickSize)}</span>
              )}
            </div>
          )}
          <div ref={containerRef} className="w-full h-full" />
        </div>
      )}

      {activeTab === 'depth' && (
        <div className="flex-1 p-4 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Cumulative Order Book Depth ({activeTicker?.symbol})</span>
            {orderBook && (
              <span className="font-mono tabular-nums">
                Spread: {formatPrice(orderBook.spread, tickSize)} ({orderBook.spreadPercent}%)
              </span>
            )}
          </div>
          {orderBook ? (
            <DepthChartSvg bids={orderBook.bids} asks={orderBook.asks} tickSize={tickSize} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">Loading depth...</div>
          )}
        </div>
      )}

      {activeTab === 'info' && activeTicker && (
        <div className="flex-1 p-5 overflow-y-auto space-y-4 text-sm">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1E293B] pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#E2E8F0]">
                {activeTicker.name} ({activeTicker.baseAsset})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeTicker.category} · {activeTicker.tags.join(' · ')}
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-base font-bold text-slate-900 dark:text-[#E2E8F0]">
                ${formatPrice(activeTicker.price, tickSize)}
              </div>
              <div className={`text-xs ${activeTicker.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                {activeTicker.changePercent24h >= 0 ? '+' : ''}
                {activeTicker.changePercent24h.toFixed(2)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">24h High</div>
              <div className="font-mono font-semibold mt-1">{formatPrice(activeTicker.high24h, tickSize)}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">24h Low</div>
              <div className="font-mono font-semibold mt-1">{formatPrice(activeTicker.low24h, tickSize)}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">24h Volume ({activeTicker.quoteAsset})</div>
              <div className="font-mono font-semibold mt-1">{formatCompactUsd(activeTicker.quoteVolume24h)}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Tick Size</div>
              <div className="font-mono font-semibold mt-1">{activeTicker.tickSize}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Min Order Step</div>
              <div className="font-mono font-semibold mt-1">{activeTicker.stepSize} {activeTicker.baseAsset}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Max Margin Leverage</div>
              <div className="font-mono font-semibold mt-1">{activeTicker.leverageMax}x</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DepthChartSvg: React.FC<{
  bids: { price: number; total: number }[];
  asks: { price: number; total: number }[];
  tickSize: number;
}> = ({ bids, asks, tickSize }) => {
  const sortedBids = [...bids].sort((a, b) => a.price - b.price);
  const sortedAsks = [...asks].sort((a, b) => a.price - b.price);
  const maxTotal = Math.max(
    sortedBids[0]?.total || 1,
    sortedAsks[sortedAsks.length - 1]?.total || 1,
    1
  );

  const w = 600;
  const h = 260;
  const mid = w / 2;

  const bidPoints = sortedBids
    .map((b, idx) => {
      const x = (idx / Math.max(1, sortedBids.length - 1)) * (mid - 8);
      const y = h - (b.total / maxTotal) * (h - 24);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const askPoints = sortedAsks
    .map((a, idx) => {
      const x = mid + 8 + (idx / Math.max(1, sortedAsks.length - 1)) * (mid - 8);
      const y = h - (a.total / maxTotal) * (h - 24);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex-1 flex flex-col">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full flex-1" preserveAspectRatio="none">
        {bidPoints && (
          <>
            <polygon points={`0,${h} ${bidPoints} ${mid - 8},${h}`} fill="rgba(14, 203, 129, 0.22)" />
            <polyline points={bidPoints} fill="none" stroke="#10B981" strokeWidth="2" />
          </>
        )}
        {askPoints && (
          <>
            <polygon points={`${mid + 8},${h} ${askPoints} ${w},${h}`} fill="rgba(246, 70, 93, 0.22)" />
            <polyline points={askPoints} fill="none" stroke="#F43F5E" strokeWidth="2" />
          </>
        )}
      </svg>
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-2">
        <span>{sortedBids[0] ? formatPrice(sortedBids[0].price, tickSize) : '—'}</span>
        <span className="text-[#10B981]">Bids · Mid · <span className="text-[#F43F5E]">Asks</span></span>
        <span>{sortedAsks[sortedAsks.length - 1] ? formatPrice(sortedAsks[sortedAsks.length - 1].price, tickSize) : '—'}</span>
      </div>
    </div>
  );
};
