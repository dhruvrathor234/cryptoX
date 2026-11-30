import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  LineChart,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { formatCompactUsd, formatPrice, formatUsd } from '../lib/formatters';

const FAQS = [
  {
    q: 'How does non-custodial Web3 DEX trading protect both traders and the exchange?',
    a: 'All DEX swaps settle directly between your MetaMask wallet and deep on-chain liquidity pools (PancakeSwap V3, Uniswap V3, ParaSwap) on BSC, Arbitrum, and Ethereum. Every token profit and loss is settled natively on-chain.',
  },
  {
    q: 'How do direct on-chain deposits and withdrawals work?',
    a: 'Users deposit BTC or EVM tokens directly to the platform custody addresses verified on-chain by transaction hash. Withdrawals are queued in real time and settled from custody to the user wallet.',
  },
  {
    q: 'How does CryptoX secure user accounts?',
    a: 'Access requires verified Google Sign-In before viewing exchange terminals, combined with TOTP Two-Factor Authentication, Anti-Phishing codes, KYC identity checks, and Withdrawal Address Whitelisting.',
  },
  {
    q: 'Which blockchain networks are supported for DEX swaps and deposits?',
    a: 'CryptoX supports BNB Smart Chain (BEP-20), Arbitrum One, Ethereum Mainnet (ERC-20), and Bitcoin Native SegWit.',
  },
];

export const HomePage: React.FC = () => {
  const {
    tickers,
    news,
    navigate,
    userProfile,
    totalEquityUsd,
    spotEquityUsd,
    marginEquityUsd,
    fundingEquityUsd,
  } = useExchange();

  const [marketTab, setMarketTab] = useState<'popular' | 'new' | 'gainers' | 'volume'>('popular');
  const [hideBalance, setHideBalance] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const displayedCoins = useMemo(() => {
    const list = [...tickers];
    if (marketTab === 'new') return list.filter((t) => t.isNew).slice(0, 6);
    if (marketTab === 'gainers') return list.sort((a, b) => b.changePercent24h - a.changePercent24h).slice(0, 6);
    if (marketTab === 'volume') return list.sort((a, b) => b.quoteVolume24h - a.quoteVolume24h).slice(0, 6);
    return list.slice(0, 6);
  }, [tickers, marketTab]);

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#080C14] text-slate-900 dark:text-[#E2E8F0]">
      {/* Executive Portfolio & Live Liquidity Split */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-10 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Account Summary + Primary Actions */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-7 sm:p-8 space-y-7">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Welcome back, {userProfile?.displayName || 'Trader'}</span>
                <span aria-hidden="true">·</span>
                <span>UID {userProfile?.cryptoxUid || '—'}</span>
                <span aria-hidden="true">·</span>
                <span className={userProfile?.kycStatus === 'Unverified' ? 'text-amber-500 font-medium' : 'text-[#10B981] font-medium'}>
                  {userProfile?.kycStatus || 'Unverified'}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.08] text-balance">
                Institutional Crypto
                <br />
                <span className="text-[#0284C7] dark:text-[#38BDF8]">Liquidity Hub</span>
              </h1>

              {/* Balance Telemetry */}
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Net Portfolio Valuation</span>
                  <button
                    onClick={() => setHideBalance((h) => !h)}
                    className="hover:text-slate-900 dark:hover:text-[#E2E8F0]"
                    aria-label="Toggle balance visibility"
                  >
                    {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
                  <span className="text-3xl sm:text-4xl font-bold">
                    {hideBalance ? '******' : totalEquityUsd.toFixed(2)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">USDT</span>
                  <span className="text-xs text-slate-400 ml-1">
                    ≈ {hideBalance ? '****' : formatUsd(totalEquityUsd)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-500 dark:text-slate-400 pt-1">
                  <span>Spot: {hideBalance ? '****' : formatUsd(spotEquityUsd)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Margin: {hideBalance ? '****' : formatUsd(marginEquityUsd)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Funding: {hideBalance ? '****' : formatUsd(fundingEquityUsd)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="px-5 py-2.5 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  Open Command Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/swap')}
                  className="px-5 py-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] hover:bg-slate-200 dark:hover:bg-[#1E293B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Web3 DEX Swap
                </button>
                <button
                  onClick={() => navigate('/assets/deposit')}
                  className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-[#1E293B] hover:border-[#38BDF8] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Deposit Crypto
                </button>
              </div>

              {userProfile?.kycStatus === 'Unverified' && (
                <div className="pt-2 border-t border-slate-100 dark:border-[#1E293B] flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Complete Identity Verification (KYC) to unlock higher withdrawal limits.
                  </span>
                  <button
                    onClick={() => navigate('/account/identification')}
                    className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline whitespace-nowrap shrink-0"
                  >
                    Verify KYC →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Market Matrix */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-3.5 mb-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-semibold">
                  {(
                    [
                      { id: 'popular', label: 'Popular' },
                      { id: 'gainers', label: 'Top Gainers' },
                      { id: 'volume', label: '24h Vol' },
                      { id: 'new', label: 'New' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setMarketTab(t.id)}
                      className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                        marketTab === t.id
                          ? 'bg-white dark:bg-[#0F1624] text-[#0284C7] dark:text-[#38BDF8] shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => navigate('/markets')}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                >
                  All Markets <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/60">
                {displayedCoins.map((t) => (
                  <button
                    key={t.symbol}
                    onClick={() => navigate('/trade', { pair: t.symbol, mode: 'spot' })}
                    className="w-full py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-[#162032]/60 px-2 rounded-lg transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <CoinIcon asset={t.baseAsset} size={28} />
                      <div>
                        <div className="text-sm font-bold">{t.baseAsset}/USDT</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.name}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-5 font-mono tabular-nums text-xs">
                      <div className="text-right">
                        <div className="font-semibold text-sm">${formatPrice(t.price, t.tickSize)}</div>
                        <div className="text-[11px] text-slate-400">Vol {formatCompactUsd(t.quoteVolume24h)}</div>
                      </div>
                      <span
                        className={`w-16 text-right font-semibold ${
                          t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {t.changePercent24h >= 0 ? '+' : ''}
                        {t.changePercent24h.toFixed(2)}%
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Execution Venues Grid (3 Columns, Single-Level Depth) */}
      <section className="border-t border-slate-200 dark:border-[#1E293B] py-12 px-4 lg:px-10">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: 'spot' })}
            className="text-left rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 hover:border-[#38BDF8] transition-colors space-y-3"
          >
            <LineChart className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
            <h2 className="font-display text-lg font-bold">Spot &amp; Chart Terminal</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Analyze live order book depth and candlestick charts across 20+ spot pairs paired directly with on-chain DEX execution.
            </p>
            <div className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 pt-1">
              Open Terminal <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            onClick={() => navigate('/swap')}
            className="text-left rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 hover:border-[#38BDF8] transition-colors space-y-3"
          >
            <Layers className="w-5 h-5 text-[#10B981]" />
            <h2 className="font-display text-lg font-bold">Non-Custodial Web3 DEX</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Execute token swaps directly from MetaMask across BNB Smart Chain, Arbitrum One, and Ethereum via PancakeSwap &amp; Uniswap liquidity.
            </p>
            <div className="text-xs font-semibold text-[#10B981] inline-flex items-center gap-1 pt-1">
              Launch DEX Swap <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            onClick={() => navigate('/assets/overview')}
            className="text-left rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 hover:border-[#38BDF8] transition-colors space-y-3"
          >
            <Wallet className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
            <h2 className="font-display text-lg font-bold">Multi-Wallet Custody</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Verify real EVM and Bitcoin deposits on-chain, track Spot/Margin/Funding sub-accounts, and manage TOTP 2FA security.
            </p>
            <div className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 pt-1">
              Manage Assets <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      </section>

      {/* Market Briefs & FAQ Section (2-Column Split, Scanner Removed) */}
      <section className="border-t border-slate-200 dark:border-[#1E293B] py-12 px-4 lg:px-10">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Market Briefs */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-3">
              <h2 className="font-display text-lg font-bold">Market Intelligence</h2>
              <button
                onClick={() => navigate('/square')}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                All Briefs →
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/60">
              {news.slice(0, 4).map((n) => (
                <button
                  key={n.id}
                  onClick={() => navigate('/square')}
                  className="w-full py-3 text-left group"
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {n.publishedAt} · {n.category}
                  </div>
                  <div className="text-xs font-semibold mt-1 group-hover:text-[#0284C7] dark:group-hover:text-[#38BDF8] transition-colors">
                    {n.title}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Exchange FAQ */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              <span>Architecture &amp; Custody Reference</span>
            </div>
            <h2 className="font-display text-2xl font-bold">Frequently Asked Questions</h2>
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] divide-y divide-slate-100 dark:divide-[#1E293B] px-5">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
