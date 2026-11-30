import React, { useState } from 'react';
import { ArrowRight, Newspaper, TrendingUp } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { formatPrice } from '../lib/formatters';

export const FuturesPage: React.FC = () => {
  const { tickers, navigate } = useExchange();
  const [contractTab, setContractTab] = useState<'usdm' | 'coinm'>('usdm');

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-10 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E293B] pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">CryptoX Perpetual Contracts &amp; Leveraged Markets</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Trade perpetual benchmarks or deploy Cross 3x / Isolated 5x Margin directly inside the live matching terminal.
          </p>
        </div>
        <button
          onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: 'isolated' })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-sm font-bold shrink-0"
        >
          <span>Open 5x Margin Terminal</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs font-semibold">
        <button
          onClick={() => setContractTab('usdm')}
          className={`px-4 py-2 rounded-md ${
            contractTab === 'usdm'
              ? 'bg-[#22D3EE] text-[#04131D]'
              : 'bg-slate-100 dark:bg-[#0F1624] text-slate-500 dark:text-slate-400'
          }`}
        >
          USDⓈ-M Contracts
        </button>
        <button
          onClick={() => setContractTab('coinm')}
          className={`px-4 py-2 rounded-md ${
            contractTab === 'coinm'
              ? 'bg-[#22D3EE] text-[#04131D]'
              : 'bg-slate-100 dark:bg-[#0F1624] text-slate-500 dark:text-slate-400'
          }`}
        >
          COIN-M Contracts
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tickers.slice(0, 9).map((t) => (
          <div
            key={t.symbol}
            className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CoinIcon asset={t.baseAsset} size={24} />
                <div>
                  <div className="text-sm font-bold">
                    {t.baseAsset}
                    {contractTab === 'usdm' ? 'USDT Perpetual' : 'USD CM'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Funding 0.0100% · Max {t.leverageMax}x</div>
                </div>
              </div>
              <span
                className={`text-xs font-mono font-semibold ${
                  t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                }`}
              >
                {t.changePercent24h >= 0 ? '+' : ''}
                {t.changePercent24h.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#1E293B]">
              <span className="text-base font-bold font-mono tabular-nums">${formatPrice(t.price, t.tickSize)}</span>
              <button
                onClick={() => navigate('/trade', { pair: t.symbol, mode: 'cross' })}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                Trade Leveraged →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EarnPage: React.FC = () => {
  const { navigate, pushToast } = useExchange();

  const pools = [
    { asset: 'USDC', apr: '4.88%', term: 'Flexible', min: '1 USDC' },
    { asset: 'USDT', apr: '4.77%', term: 'Flexible', min: '1 USDT' },
    { asset: 'BNB', apr: '1.95% - 6.40%', term: 'Flexible / 90D', min: '0.01 BNB' },
    { asset: 'SOL', apr: '6.80%', term: 'Locked 60D', min: '0.1 SOL' },
    { asset: 'ETH', apr: '3.25%', term: 'Flexible Staking', min: '0.005 ETH' },
    { asset: 'BTC', apr: '1.25%', term: 'Flexible', min: '0.001 BTC' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-10 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E293B] pb-6">
        <div>
          <h1 className="text-2xl font-bold">CryptoX Simple Earn</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Put idle digital assets to work with daily yield distribution and flexible redemption.
          </p>
        </div>
        <button
          onClick={() => navigate('/assets/funding')}
          className="px-4 py-2 rounded-md border border-slate-300 dark:border-[#1E293B] text-xs font-semibold hover:border-[#38BDF8]"
        >
          View Funding Wallet
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-[#1E293B] text-xs text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-medium">Coin</th>
              <th className="py-3 px-4 font-medium">Est. APR</th>
              <th className="py-3 px-4 font-medium">Duration</th>
              <th className="py-3 px-4 font-medium">Min. Subscription</th>
              <th className="py-3 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50">
            {pools.map((p) => (
              <tr key={p.asset} className="hover:bg-slate-50 dark:hover:bg-[#162032]/40">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2.5 font-bold">
                    <CoinIcon asset={p.asset} size={24} />
                    {p.asset}
                  </div>
                </td>
                <td className="py-3.5 px-4 font-mono font-bold text-[#10B981]">{p.apr}</td>
                <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">{p.term}</td>
                <td className="py-3.5 px-4 font-mono text-xs">{p.min}</td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    onClick={() =>
                      pushToast({
                        type: 'success',
                        title: `Simple Earn (${p.asset})`,
                        message: `Subscribed to ${p.asset} ${p.term} yield pool at ${p.apr} APR.`,
                      })
                    }
                    className="px-4 py-1.5 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
                  >
                    Subscribe
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SquarePage: React.FC = () => {
  const { news, tickers, navigate } = useExchange();

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1E293B] pb-4">
        <div className="flex items-center gap-2.5">
          <Newspaper className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
          <h1 className="text-2xl font-bold">CryptoX Square &amp; Market Research</h1>
        </div>
        <button
          onClick={() => navigate('/markets')}
          className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
        >
          Live Markets →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          {news.map((n) => (
            <article
              key={n.id}
              className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{n.source}</span>
                <span>·</span>
                <span>{n.category}</span>
                <span>·</span>
                <span>{n.publishedAt}</span>
              </div>
              <h2 className="text-base font-bold">{n.title}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{n.summary}</p>
            </article>
          ))}
        </div>

        <aside className="rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-bold">
            <TrendingUp className="w-4 h-4 text-[#10B981]" />
            <span>Trending Pairs</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/50">
            {tickers.slice(0, 6).map((t) => (
              <button
                key={t.symbol}
                onClick={() => navigate('/trade', { pair: t.symbol, mode: 'spot' })}
                className="w-full py-2.5 flex items-center justify-between text-xs hover:text-[#0284C7] dark:hover:text-[#38BDF8]"
              >
                <span className="font-semibold">{t.symbol}</span>
                <span className={`font-mono ${t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                  {t.changePercent24h >= 0 ? '+' : ''}
                  {t.changePercent24h.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
