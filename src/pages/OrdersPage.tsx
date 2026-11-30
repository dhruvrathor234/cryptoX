import React, { useState } from 'react';
import { useExchange } from '../context/ExchangeContext';
import { formatAmount, formatPrice, formatTimestamp, getExplorerTxUrl } from '../lib/formatters';

export type OrdersSubView = 'assets' | 'spot' | 'margin' | 'convert';

export const OrdersPage: React.FC<{ view: OrdersSubView }> = ({ view }) => {
  const { orders, transfers, cancelOrder, navigate } = useExchange();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [assetFilter, setAssetFilter] = useState('');

  if (view === 'assets' || view === 'convert') {
    const filteredTransfers = transfers.filter((t) => {
      if (view === 'convert' && t.type !== 'CONVERT') return false;
      if (view === 'assets' && typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (assetFilter && !t.asset.toLowerCase().includes(assetFilter.toLowerCase())) return false;
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">
            {view === 'convert' ? 'DEX Swap & Convert History' : 'Assets & Ledger History'}
          </h1>
          <div className="flex items-center gap-2">
            {view === 'assets' && (
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 px-3 rounded-md border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] text-xs"
              >
                <option value="ALL">All Types</option>
                <option value="DEPOSIT">Deposit</option>
                <option value="WITHDRAW">Withdraw</option>
                <option value="CONVERT">DEX Swap</option>
                <option value="TRANSFER">Transfer</option>
                <option value="BORROW">Borrow</option>
                <option value="REPAY">Repay</option>
              </select>
            )}
            <input
              value={assetFilter}
              onChange={(e) => setAssetFilter(e.target.value)}
              placeholder="Filter Coin (e.g. USDT)"
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-medium">Time</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Coin</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Route / Network</th>
                <th className="py-3 px-4 font-medium text-right">Status / Tx</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
              {filteredTransfers.map((t, idx) => (
                <tr key={t.id || idx}>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{formatTimestamp(t.createdAt)}</td>
                  <td className="py-3 px-4 font-sans font-semibold">{t.type}</td>
                  <td className="py-3 px-4 font-sans font-bold">
                    {t.type === 'CONVERT' ? `${t.asset} → ${t.toAsset}` : t.asset}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {t.type === 'CONVERT'
                      ? `${formatAmount(t.amount, 4)} → ${formatAmount(t.toAmount, 6)}`
                      : formatAmount(t.amount, 6)}
                  </td>
                  <td className="py-3 px-4 font-sans text-slate-500 dark:text-slate-400">
                    {t.fromAccount} → {t.toAccount} ({t.network})
                  </td>
                  <td className="py-3 px-4 text-right font-sans">
                    <span className="text-[#10B981] font-semibold">{t.status}</span>
                    {t.txHash && t.txHash.startsWith('0x') && (
                      <div>
                        <a
                          href={getExplorerTxUrl(t.network, t.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-mono text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                        >
                          {t.txHash.slice(0, 10)}...
                        </a>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filteredTransfers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center font-sans text-slate-500 dark:text-slate-400">
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) =>
    view === 'spot' ? o.tradeMode === 'spot' : o.tradeMode !== 'spot'
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{view === 'spot' ? 'Spot Orders' : 'Margin Orders'}</h1>
        <button
          onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: view === 'spot' ? 'spot' : 'cross' })}
          className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
        >
          New {view === 'spot' ? 'Spot' : 'Margin'} Order
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-medium">Date</th>
              <th className="py-3 px-4 font-medium">Pair</th>
              <th className="py-3 px-4 font-medium">Type</th>
              <th className="py-3 px-4 font-medium">Side</th>
              <th className="py-3 px-4 font-medium text-right">Price</th>
              <th className="py-3 px-4 font-medium text-right">Amount</th>
              <th className="py-3 px-4 font-medium text-right">Total</th>
              <th className="py-3 px-4 font-medium text-right">Status / Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
            {filteredOrders.map((o) => (
              <tr key={o.orderId}>
                <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{formatTimestamp(o.createdAt)}</td>
                <td className="py-3 px-4 font-sans font-bold">{o.symbol}</td>
                <td className="py-3 px-4 font-sans">
                  {o.type} · {o.leverage}x
                </td>
                <td className={`py-3 px-4 font-sans font-bold ${o.side === 'BUY' ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                  {o.side}
                </td>
                <td className="py-3 px-4 text-right">{formatPrice(o.price)}</td>
                <td className="py-3 px-4 text-right">{formatAmount(o.amount, 5)}</td>
                <td className="py-3 px-4 text-right">{o.total.toFixed(2)} {o.quoteAsset}</td>
                <td className="py-3 px-4 text-right font-sans">
                  {o.status === 'OPEN' ? (
                    <button onClick={() => void cancelOrder(o)} className="text-[#0284C7] dark:text-[#38BDF8] hover:underline font-semibold">
                      Cancel
                    </button>
                  ) : (
                    <span className={o.status === 'FILLED' ? 'text-[#10B981]' : 'text-slate-500 dark:text-slate-400'}>{o.status}</span>
                  )}
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center font-sans text-slate-500 dark:text-slate-400">
                  No orders recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
