import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import { formatAmount, formatPrice, formatUsd, getExplorerTxUrl } from '../lib/formatters';

const ALLOCATION_COLORS = ['#22D3EE', '#10B981', '#6366F1', '#F59E0B', '#64748B'];

export const DashboardPage: React.FC = () => {
  const {
    userProfile,
    firebaseUser,
    wallets,
    tickers,
    transfers,
    totalEquityUsd,
    spotEquityUsd,
    marginEquityUsd,
    fundingEquityUsd,
    marginLevel,
    news,
    securitySettings,
    priceAlerts,
    addPriceAlert,
    removePriceAlert,
    togglePriceAlert,
    navigate,
  } = useExchange();

  const [hide, setHide] = useState(false);
  const [tableTab, setTableTab] = useState<'all' | 'held' | 'gainers'>('all');
  const [assetQuery, setAssetQuery] = useState('');
  const [alertSymbol, setAlertSymbol] = useState('BTC/USDT');
  const [alertCondition, setAlertCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertTarget, setAlertTarget] = useState('');

  const getUsdPrice = (asset: string) => {
    if (asset === 'USDT' || asset === 'USDC' || asset === 'FDUSD') return 1;
    return tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT')?.price ?? 0;
  };

  const holdingRows = useMemo(() => {
    const walletMap = new Map(wallets.map((w) => [w.asset, w]));
    const core = Array.from(
      new Set([
        'BTC',
        'ETH',
        'BNB',
        'SOL',
        'USDT',
        'USDC',
        ...wallets.map((w) => w.asset),
        ...tickers.slice(0, 10).map((t) => t.baseAsset),
      ])
    );
    return core.map((asset) => {
      const w = walletMap.get(asset);
      const totalQty = w ? w.spotAvailable + w.spotLocked + w.fundingAvailable + w.marginCollateral : 0;
      const px = getUsdPrice(asset);
      const ticker = tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT');
      return {
        asset,
        totalQty,
        usdValue: totalQty * px,
        px,
        ticker,
      };
    });
  }, [wallets, tickers]);

  const allocationSegments = useMemo(() => {
    const held = holdingRows.filter((r) => r.usdValue > 0.01).sort((a, b) => b.usdValue - a.usdValue);
    const total = held.reduce((s, r) => s + r.usdValue, 0);
    if (total <= 0) return [];
    return held.slice(0, 5).map((item, idx) => ({
      asset: item.asset,
      usdValue: item.usdValue,
      pct: (item.usdValue / total) * 100,
      color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
    }));
  }, [holdingRows]);

  const filteredRows = useMemo(() => {
    const q = assetQuery.trim().toLowerCase();
    let list = [...holdingRows];
    if (tableTab === 'held') {
      list = list.filter((r) => r.totalQty > 0);
    } else if (tableTab === 'gainers') {
      list = list.sort((a, b) => (b.ticker?.changePercent24h ?? 0) - (a.ticker?.changePercent24h ?? 0));
    }
    if (q) {
      list = list.filter((r) => r.asset.toLowerCase().includes(q));
    }
    return list;
  }, [holdingRows, tableTab, assetQuery]);

  const { change24hUsd, change24hPct } = useMemo(() => {
    let delta = 0;
    for (const r of holdingRows) {
      if (r.usdValue > 0 && r.ticker) {
        const prevVal = r.usdValue / (1 + r.ticker.changePercent24h / 100);
        delta += r.usdValue - prevVal;
      }
    }
    const baseVal = totalEquityUsd - delta;
    const pct = baseVal > 0.01 ? (delta / baseVal) * 100 : 0;
    return { change24hUsd: delta, change24hPct: pct };
  }, [holdingRows, totalEquityUsd]);

  const isUnverified = userProfile?.kycStatus === 'Unverified';

  return (
    <div className="space-y-6">
      {/* Identity Header & Quick Action Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {firebaseUser?.photoURL ? (
            <img
              src={firebaseUser.photoURL}
              alt={userProfile?.displayName || 'Trader'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover ring-1 ring-slate-200 dark:ring-[#1E293B]"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#22D3EE] text-[#04131D] font-extrabold text-lg flex items-center justify-center">
              {(userProfile?.displayName || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-lg font-bold">{userProfile?.displayName || 'CryptoX Trader'}</h1>
              <span
                className={`text-xs font-semibold inline-flex items-center gap-1 ${
                  isUnverified ? 'text-amber-500' : 'text-[#10B981]'
                }`}
              >
                {isUnverified ? <ShieldAlert className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                {userProfile?.kycStatus || 'Unverified'}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
              UID {userProfile?.cryptoxUid || '—'} · {userProfile?.vipLevel || 'Regular User'} · 2FA{' '}
              {securitySettings?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/assets/deposit')}
            className="px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold transition-colors cursor-pointer"
          >
            Deposit
          </button>
          <button
            onClick={() => navigate('/assets/withdraw')}
            className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-[#162032] hover:bg-slate-200 dark:hover:bg-[#1E293B] text-xs font-semibold transition-colors cursor-pointer"
          >
            Withdraw
          </button>
          <button
            onClick={() => navigate('/swap')}
            className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-[#162032] hover:bg-slate-200 dark:hover:bg-[#1E293B] text-xs font-semibold transition-colors cursor-pointer"
          >
            DEX Swap
          </button>
          <button
            onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: 'spot' })}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1E293B] hover:border-[#38BDF8] text-xs font-semibold transition-colors cursor-pointer"
          >
            Spot Terminal
          </button>
          {isUnverified && (
            <button
              onClick={() => navigate('/account/identification')}
              className="px-4 py-2 rounded-lg border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 text-xs font-semibold transition-colors cursor-pointer"
            >
              Verify KYC →
            </button>
          )}
        </div>
      </div>

      {/* Full-Width 4-Column KPI Telemetry Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Net Equity</span>
            <button onClick={() => setHide((h) => !h)} aria-label="Toggle balance visibility">
              {hide ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold">
            {hide ? '******' : totalEquityUsd.toFixed(2)} <span className="text-xs font-normal text-slate-400">USDT</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums flex items-center justify-between gap-2">
            <span>≈ {hide ? '****' : formatUsd(totalEquityUsd)}</span>
            {!hide && (
              <span className={change24hUsd >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}>
                24h {change24hUsd >= 0 ? '+' : ''}
                {formatUsd(change24hUsd)} ({change24hPct >= 0 ? '+' : ''}
                {change24hPct.toFixed(2)}%)
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Spot Wallet</span>
            <button onClick={() => navigate('/assets/spot')} className="text-[#0284C7] dark:text-[#38BDF8] hover:underline">
              Open →
            </button>
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold">
            {hide ? '****' : formatUsd(spotEquityUsd)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Funding: {hide ? '****' : formatUsd(fundingEquityUsd)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Margin Collateral</span>
            <button onClick={() => navigate('/assets/margin')} className="text-[#0284C7] dark:text-[#38BDF8] hover:underline">
              Details →
            </button>
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold">
            {hide ? '****' : formatUsd(marginEquityUsd)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Health Level: {marginLevel >= 999 ? '999+ Safe' : `${marginLevel.toFixed(2)}x`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Security Posture</span>
            <button onClick={() => navigate('/account/security')} className="text-[#0284C7] dark:text-[#38BDF8] hover:underline">
              Manage →
            </button>
          </div>
          <div className="text-lg font-bold flex items-center gap-2">
            {securitySettings?.twoFactorEnabled ? (
              <>
                <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                <span>2FA Protected</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                <span>2FA Inactive</span>
              </>
            )}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Whitelist: {securitySettings?.withdrawalWhitelistEnabled ? 'Enabled' : 'Disabled'}
          </div>
        </div>
      </div>

      {/* Live Portfolio Allocation Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Wallet className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Asset Allocation Breakdown</span>
          </div>
          <button
            onClick={() => navigate('/assets/overview')}
            className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
          >
            Wallet Transfer →
          </button>
        </div>

        {allocationSegments.length > 0 ? (
          <>
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-[#162032] flex">
              {allocationSegments.map((seg) => (
                <div
                  key={seg.asset}
                  style={{ width: `${Math.max(seg.pct, 1)}%`, backgroundColor: seg.color }}
                  title={`${seg.asset}: ${seg.pct.toFixed(1)}%`}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono tabular-nums pt-1">
              {allocationSegments.map((seg) => (
                <div key={seg.asset} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="font-sans font-semibold text-slate-800 dark:text-[#E2E8F0]">{seg.asset}</span>
                  <span className="text-slate-500 dark:text-slate-400">{seg.pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400 py-1">
            No deposited holdings yet. Deposit verified on-chain crypto or connect MetaMask on DEX Swap to trade directly from your wallet.
          </div>
        )}
      </div>

      {/* Asymmetric Lower Command Grid: Left Ledger (8 cols) + Right Activity & Briefs (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-semibold">
              {(
                [
                  { id: 'all', label: 'All Assets' },
                  { id: 'held', label: 'Held Balances' },
                  { id: 'gainers', label: 'Top Movers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTableTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                    tableTab === tab.id
                      ? 'bg-white dark:bg-[#0F1624] text-[#0284C7] dark:text-[#38BDF8] shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={assetQuery}
                onChange={(e) => setAssetQuery(e.target.value)}
                placeholder="Filter coin..."
                className="h-8 pl-8 pr-3 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs focus:outline-none focus:ring-1 focus:ring-[#38BDF8]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 font-medium">Asset</th>
                  <th className="py-2.5 font-medium text-right">Balance</th>
                  <th className="py-2.5 font-medium text-right">Spot Price</th>
                  <th className="py-2.5 font-medium text-right">24h Chg</th>
                  <th className="py-2.5 font-medium text-right">Execution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/60 font-mono tabular-nums">
                {filteredRows.map((row) => (
                  <tr key={row.asset} className="hover:bg-slate-50 dark:hover:bg-[#162032]/50 transition-colors">
                    <td className="py-3 font-sans">
                      <div className="flex items-center gap-2.5 font-bold">
                        <CoinIcon asset={row.asset} size={22} />
                        <span>{row.asset}</span>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <div>{hide ? '****' : formatAmount(row.totalQty, 6)}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {hide ? '****' : formatUsd(row.usdValue)}
                      </div>
                    </td>
                    <td className="py-3 text-right">${formatPrice(row.px, row.ticker?.tickSize ?? 0.01)}</td>
                    <td
                      className={`py-3 text-right font-semibold ${
                        (row.ticker?.changePercent24h ?? 0) >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                      }`}
                    >
                      {row.ticker
                        ? `${row.ticker.changePercent24h >= 0 ? '+' : ''}${row.ticker.changePercent24h.toFixed(2)}%`
                        : '0.00%'}
                    </td>
                    <td className="py-3 text-right font-sans whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          onClick={() => navigate('/assets/deposit')}
                          className="text-[#10B981] hover:underline font-semibold"
                        >
                          Deposit
                        </button>
                        <button
                          onClick={() => navigate('/swap')}
                          className="text-[#0284C7] dark:text-[#38BDF8] hover:underline font-semibold"
                        >
                          Swap
                        </button>
                        <button
                          onClick={() =>
                            navigate('/trade', {
                              pair: row.asset === 'USDT' || row.asset === 'USDC' ? 'BTC/USDT' : `${row.asset}/USDT`,
                              mode: 'spot',
                            })
                          }
                          className="text-slate-600 dark:text-slate-300 hover:underline font-semibold"
                        >
                          Chart
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center font-sans text-slate-500 dark:text-slate-400">
                      No matching assets in this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Recent On-Chain Activity & Exchange Briefs */}
        <div className="xl:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Recent Transfers &amp; Swaps</h2>
              <button
                onClick={() => navigate('/orders/assets')}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                History →
              </button>
            </div>
            {transfers.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/60">
                {transfers.slice(0, 4).map((tr) => (
                  <div key={tr.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {tr.type} · {tr.asset}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {tr.fromAccount} → {tr.toAccount}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="font-semibold">{formatAmount(tr.amount, 5)}</div>
                      {tr.txHash ? (
                        <a
                          href={getExplorerTxUrl(tr.network || 'ETH', tr.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[11px] text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                        >
                          Tx <ArrowUpRight className="w-3 h-3" />
                        </a>
                      ) : (
                        <div className="text-[11px] text-[#10B981]">{tr.status}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No deposits, withdrawals, or DEX swaps recorded yet.
              </div>
            )}
          </div>

          {/* Live WebSocket Price Alerts */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                <h2 className="font-display text-base font-bold">Live Price Alerts</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {priceAlerts.filter((a) => a.active).length} active
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = parseFloat(alertTarget);
                if (!Number.isFinite(num) || num <= 0) return;
                addPriceAlert(alertSymbol, alertCondition, num);
                setAlertTarget('');
              }}
              className="grid grid-cols-12 gap-2"
            >
              <select
                value={alertSymbol}
                onChange={(e) => setAlertSymbol(e.target.value)}
                className="col-span-5 h-9 px-2 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-semibold focus:outline-none"
              >
                {tickers.slice(0, 12).map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>
              <select
                value={alertCondition}
                onChange={(e) => setAlertCondition(e.target.value as 'ABOVE' | 'BELOW')}
                className="col-span-3 h-9 px-2 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-semibold focus:outline-none"
              >
                <option value="ABOVE">≥</option>
                <option value="BELOW">≤</option>
              </select>
              <input
                type="number"
                step="any"
                placeholder="Target $"
                value={alertTarget}
                onChange={(e) => setAlertTarget(e.target.value)}
                className="col-span-4 h-9 px-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-mono focus:outline-none focus:ring-1 focus:ring-[#38BDF8]"
              />
              <button
                type="submit"
                className="col-span-12 h-9 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Arm Real-Time Alert</span>
              </button>
            </form>

            {priceAlerts.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/60 max-h-48 overflow-y-auto">
                {priceAlerts.map((al) => (
                  <div key={al.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold font-mono tabular-nums">
                        {al.symbol} {al.condition === 'ABOVE' ? '≥' : '≤'} ${al.targetPrice}
                      </div>
                      <div className={`text-[11px] ${al.active ? 'text-[#10B981]' : 'text-slate-400'}`}>
                        {al.active ? 'Armed · Live WebSocket' : 'Triggered'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!al.active && (
                        <button
                          type="button"
                          onClick={() => togglePriceAlert(al.id)}
                          title="Re-arm alert"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#162032] text-[#0284C7] dark:text-[#38BDF8]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePriceAlert(al.id)}
                        title="Delete alert"
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#162032] text-slate-400 hover:text-[#F43F5E]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Set a price threshold to get instant toast alerts on live ticker ticks.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Market Announcements</h2>
              <button
                onClick={() => navigate('/square')}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                More →
              </button>
            </div>
            <div className="space-y-3">
              {news.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className="pb-3 border-b border-slate-100 dark:border-[#1E293B]/60 last:border-0 last:pb-0"
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {n.publishedAt} · {n.category}
                  </div>
                  <div className="text-xs font-medium mt-1 leading-snug">{n.title}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
