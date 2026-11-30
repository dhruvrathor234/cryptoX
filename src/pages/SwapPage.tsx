import React from 'react';
import { ArrowUpRight, Layers, ShieldCheck, Zap } from 'lucide-react';
import { DexSwapWidget } from '../components/DexSwapWidget';
import { useExchange } from '../context/ExchangeContext';
import { formatTimestamp, getExplorerTxUrl } from '../lib/formatters';

export const SwapPage: React.FC = () => {
  const { transfers, custodyConfig, navigate } = useExchange();

  const dexHistory = transfers.filter((t) => t.type === 'CONVERT' && t.network.startsWith('DEX_'));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Non-Custodial Architecture & Live Market Advantages */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            Zero Custody Liability · 100% Real On-Chain Settlement
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight">
            CryptoX Web3 DEX Aggregator
          </h1>

          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Swap directly from your <strong>MetaMask wallet</strong> across real decentralized liquidity pools
            (<strong>PancakeSwap V3</strong>, <strong>Uniswap V3</strong>, <strong>Camelot</strong>, and{' '}
            <strong>ParaSwap</strong>) on BNB Smart Chain, Arbitrum One, and Ethereum Mainnet. Every profit,
            loss, and fill settles purely against external on-chain liquidity — never from exchange treasury funds.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] space-y-1.5">
              <div className="flex items-center gap-2 font-bold">
                <Zap className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                Best Multi-Pool Pricing
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                ParaSwap automatically splits swaps across PancakeSwap, Uniswap V3 &amp; Curve to minimize slippage.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] space-y-1.5">
              <div className="flex items-center gap-2 font-bold">
                <Layers className="w-4 h-4 text-[#10B981]" />
                Automated Partner Revenue
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                {custodyConfig.evmAddress
                  ? `0.25% swap partner fee routes automatically on-chain to ${custodyConfig.evmAddress.slice(0, 6)}...${custodyConfig.evmAddress.slice(-4)}.`
                  : 'Configure EVM Custody Wallet to collect 0.25% on-chain swap partner fees automatically.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/trade', { pair: 'BNB/USDT' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] hover:border-[#38BDF8] text-xs font-bold"
            >
              Open Live Pro Charts Terminal <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Swap Card */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 sm:p-6 shadow-sm">
          <DexSwapWidget />
        </div>
      </div>

      {/* Recent On-Chain DEX Swap History */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Your Verified On-Chain DEX Swap History</h2>
          <button
            type="button"
            onClick={() => navigate('/orders/convert')}
            className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
          >
            View All Swaps →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Swap Pair</th>
                <th className="py-2.5 pr-4 font-medium text-right">Amounts</th>
                <th className="py-2.5 pr-4 font-medium">Chain &amp; DEX Route</th>
                <th className="py-2.5 text-right font-medium">Tx Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
              {dexHistory.slice(0, 8).map((tx, idx) => (
                <tr key={tx.id || idx}>
                  <td className="py-2.5 pr-4 text-slate-500 dark:text-slate-400">{formatTimestamp(tx.createdAt)}</td>
                  <td className="py-2.5 pr-4 font-sans font-bold">
                    {tx.asset} → {tx.toAsset}
                  </td>
                  <td className="py-2.5 pr-4 text-right">
                    {tx.amount} {tx.asset} → {tx.toAmount.toFixed(6)} {tx.toAsset}
                  </td>
                  <td className="py-2.5 pr-4 font-sans text-slate-500 dark:text-slate-400">
                    {tx.network.replace('DEX_', '')} · {tx.toAccount}
                  </td>
                  <td className="py-2.5 text-right">
                    <a
                      href={getExplorerTxUrl(tx.network, tx.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                    >
                      {tx.txHash.slice(0, 10)}...
                    </a>
                  </td>
                </tr>
              ))}
              {dexHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center font-sans text-slate-500 dark:text-slate-400">
                    No on-chain DEX swaps recorded on your signed-in account yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
