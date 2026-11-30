import React, { useMemo, useState } from 'react';
import { ShieldCheck, Wallet } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { DexSwapWidget } from '../components/DexSwapWidget';
import { formatPrice } from '../lib/formatters';

export const BuyCryptoPage: React.FC<{ initialTab?: 'buy' | 'convert' }> = ({ initialTab = 'buy' }) => {
  const { tickers, firebaseUser, userProfile, login, navigate } = useExchange();
  const [tab, setTab] = useState<'buy' | 'convert'>(initialTab);

  // Live Quote & Deposit Funding State
  const [fiatAmount, setFiatAmount] = useState('500');
  const [buyAsset, setBuyAsset] = useState('USDT');

  const assetList = useMemo(() => {
    const set = new Set<string>(['USDT', 'USDC', 'BTC', 'ETH', 'BNB', 'SOL']);
    for (const t of tickers) set.add(t.baseAsset);
    return Array.from(set);
  }, [tickers]);

  const getUsdPrice = (asset: string) => {
    if (asset === 'USDT' || asset === 'USDC' || asset === 'FDUSD') return 1;
    return tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT')?.price ?? 0;
  };

  const buyPrice = getUsdPrice(buyAsset);
  const receiveBuyQty = buyPrice > 0 ? (parseFloat(fiatAmount) || 0) / buyPrice : 0;

  const handleFundRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await login();
      return;
    }
    if (userProfile?.kycStatus === 'Unverified') {
      navigate('/account/identification');
      return;
    }
    navigate('/assets/deposit');
  };

  const hotPairs = useMemo(() => tickers.slice(0, 6), [tickers]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#1E293B] text-sm font-semibold">
        <button
          onClick={() => setTab('buy')}
          className={`pb-3 border-b-2 transition-colors ${
            tab === 'buy'
              ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
              : 'border-transparent text-slate-500 dark:text-slate-400'
          }`}
        >
          Deposit &amp; Fund Spot
        </button>
        <button
          onClick={() => setTab('convert')}
          className={`pb-3 border-b-2 transition-colors ${
            tab === 'convert'
              ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
              : 'border-transparent text-slate-500 dark:text-slate-400'
          }`}
        >
          Convert (0% Fee)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          <h1 className="text-3xl font-extrabold tracking-tight">
            {tab === 'buy' ? 'Fund Your Wallet with Real Crypto' : 'CryptoX Instant Convert'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {tab === 'buy'
              ? 'Calculate live USD market conversion rates across all coins and fund your CryptoX Spot wallet via direct Web3 MetaMask transfer or verified on-chain transaction hash.'
              : 'Swap any supported crypto asset held in your Spot wallet with zero trading fees and live market settlement rates.'}
          </p>

          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Live Reference Markets</div>
            <div className="grid grid-cols-2 gap-3">
              {hotPairs.map((t) => (
                <div
                  key={t.symbol}
                  className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 dark:bg-[#080C14]"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <CoinIcon asset={t.baseAsset} size={18} />
                    {t.baseAsset}
                  </span>
                  <span className="font-mono tabular-nums">${formatPrice(t.price, t.tickSize)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          {tab === 'buy' ? (
            <form
              onSubmit={(e) => void handleFundRedirect(e)}
              className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-5"
            >
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Target Value (USD Equivalent)</label>
                <div className="flex items-center h-12 px-4 rounded-lg bg-slate-100 dark:bg-[#162032]">
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={fiatAmount}
                    onChange={(e) => setFiatAmount(e.target.value)}
                    className="w-full bg-transparent text-lg font-bold font-mono focus:outline-none"
                  />
                  <span className="text-sm font-bold text-slate-500 dark:text-slate-400">USD</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Estimated Crypto Amount (Live Market Rate)</label>
                <div className="flex items-center justify-between h-12 px-4 rounded-lg bg-slate-100 dark:bg-[#162032]">
                  <span className="text-lg font-bold font-mono tabular-nums">
                    {receiveBuyQty > 0 ? receiveBuyQty.toFixed(6) : '0.00'}
                  </span>
                  <select
                    value={buyAsset}
                    onChange={(e) => setBuyAsset(e.target.value)}
                    className="bg-transparent text-sm font-bold focus:outline-none"
                  >
                    {assetList.map((a) => (
                      <option key={a} value={a} className="bg-[#0F1624]">
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] text-xs space-y-1">
                <div className="flex items-center gap-2 font-semibold">
                  <Wallet className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>Direct On-Chain &amp; Web3 Settlement</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                  CryptoX verifies deposits directly against Ethereum, BNB Smart Chain, Arbitrum One, and Bitcoin mainnet RPC nodes.
                </p>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-sm font-bold transition-colors"
              >
                {!firebaseUser
                  ? 'Sign In to Open Account'
                  : userProfile?.kycStatus === 'Unverified'
                    ? 'Complete KYC Verification First →'
                    : `Deposit ${buyAsset} On-Chain →`}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Real on-chain confirmations · Zero demo credits</span>
              </div>
            </form>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 sm:p-6">
              <DexSwapWidget />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
