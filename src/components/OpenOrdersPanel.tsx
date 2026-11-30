import React, { useState } from 'react';
import { useExchange } from '../context/ExchangeContext';
import { formatAmount, formatPrice, formatTimestamp } from '../lib/formatters';

export const OpenOrdersPanel: React.FC = () => {
  const {
    firebaseUser,
    login,
    orders,
    userTrades,
    wallets,
    tickers,
    cancelOrder,
    cancelAllOrders,
    navigate,
  } = useExchange();

  const [tab, setTab] = useState<'open' | 'history' | 'trades' | 'holdings'>('open');
  const openOrders = orders.filter((o) => o.status === 'OPEN' || o.status === 'PARTIALLY_FILLED');

  const getUsdPrice = (asset: string) => {
    if (asset === 'USDT' || asset === 'USDC') return 1;
    return tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT')?.price ?? 0;
  };

  return (
    <div className="bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between px-4 h-11 border-b border-slate-200 dark:border-[#1E293B]">
        <div className="flex items-center gap-6 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setTab('open')}
            className={`py-3 border-b-2 whitespace-nowrap ${
              tab === 'open'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Open Orders ({openOrders.length})
          </button>
          <button
            onClick={() => setTab('history')}
            className={`py-3 border-b-2 whitespace-nowrap ${
              tab === 'history'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Order History
          </button>
          <button
            onClick={() => setTab('trades')}
            className={`py-3 border-b-2 whitespace-nowrap ${
              tab === 'trades'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Trade History
          </button>
          <button
            onClick={() => setTab('holdings')}
            className={`py-3 border-b-2 whitespace-nowrap ${
              tab === 'holdings'
                ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]'
            }`}
          >
            Holdings
          </button>
        </div>

        {tab === 'open' && openOrders.length > 0 && (
          <button
            onClick={() => void cancelAllOrders()}
            className="text-xs font-semibold text-[#F43F5E] hover:underline"
          >
            Cancel All
          </button>
        )}
      </div>

      {!firebaseUser ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Sign in to view your live open orders, trade history, and wallet balances.</p>
          <button
            onClick={() => void login()}
            className="px-4 py-2 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
          >
            Sign In with Google
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto min-h-[190px]">
          {tab === 'open' && (
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Pair</th>
                  <th className="py-2.5 px-4 font-medium">Type</th>
                  <th className="py-2.5 px-4 font-medium">Side</th>
                  <th className="py-2.5 px-4 font-medium text-right">Price</th>
                  <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-4 font-medium text-right">Filled</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
                {openOrders.map((o) => (
                  <tr key={o.orderId} className="hover:bg-slate-50 dark:hover:bg-[#0F1624]">
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{formatTimestamp(o.createdAt)}</td>
                    <td className="py-2.5 px-4 font-sans font-semibold">{o.symbol}</td>
                    <td className="py-2.5 px-4 font-sans">
                      {o.type} · {o.tradeMode.toUpperCase()}
                    </td>
                    <td className={`py-2.5 px-4 font-sans font-semibold ${o.side === 'BUY' ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                      {o.side}
                    </td>
                    <td className="py-2.5 px-4 text-right">{formatPrice(o.price)}</td>
                    <td className="py-2.5 px-4 text-right">{formatAmount(o.amount, 5)}</td>
                    <td className="py-2.5 px-4 text-right">{formatAmount(o.filledAmount, 5)}</td>
                    <td className="py-2.5 px-4 text-right">{o.total.toFixed(2)} {o.quoteAsset}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => void cancelOrder(o)}
                        className="font-sans text-[#0284C7] dark:text-[#38BDF8] hover:underline font-medium"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
                {openOrders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-12 text-center font-sans text-slate-500 dark:text-slate-400">
                      You have no open orders.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'history' && (
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Pair</th>
                  <th className="py-2.5 px-4 font-medium">Mode / Type</th>
                  <th className="py-2.5 px-4 font-medium">Side</th>
                  <th className="py-2.5 px-4 font-medium text-right">Price</th>
                  <th className="py-2.5 px-4 font-medium text-right">Executed</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total</th>
                  <th className="py-2.5 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
                {orders.slice(0, 30).map((o) => (
                  <tr key={o.orderId} className="hover:bg-slate-50 dark:hover:bg-[#0F1624]">
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{formatTimestamp(o.createdAt)}</td>
                    <td className="py-2.5 px-4 font-sans font-semibold">{o.symbol}</td>
                    <td className="py-2.5 px-4 font-sans">
                      {o.tradeMode.toUpperCase()} / {o.type}
                    </td>
                    <td className={`py-2.5 px-4 font-sans font-semibold ${o.side === 'BUY' ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                      {o.side}
                    </td>
                    <td className="py-2.5 px-4 text-right">{formatPrice(o.price)}</td>
                    <td className="py-2.5 px-4 text-right">{formatAmount(o.filledAmount, 5)}</td>
                    <td className="py-2.5 px-4 text-right">{o.total.toFixed(2)} {o.quoteAsset}</td>
                    <td className="py-2.5 px-4 text-right font-sans">
                      <span className={o.status === 'FILLED' ? 'text-[#10B981]' : o.status === 'CANCELED' ? 'text-slate-500 dark:text-slate-400' : 'text-[#0284C7] dark:text-[#38BDF8]'}>
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center font-sans text-slate-500 dark:text-slate-400">
                      No order history yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'trades' && (
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Time</th>
                  <th className="py-2.5 px-4 font-medium">Pair</th>
                  <th className="py-2.5 px-4 font-medium">Side</th>
                  <th className="py-2.5 px-4 font-medium text-right">Price</th>
                  <th className="py-2.5 px-4 font-medium text-right">Executed</th>
                  <th className="py-2.5 px-4 font-medium text-right">Fee</th>
                  <th className="py-2.5 px-4 font-medium text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
                {userTrades.slice(0, 30).map((t) => (
                  <tr key={t.id || t.orderId} className="hover:bg-slate-50 dark:hover:bg-[#0F1624]">
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{formatTimestamp(t.createdAt)}</td>
                    <td className="py-2.5 px-4 font-sans font-semibold">{t.symbol}</td>
                    <td className={`py-2.5 px-4 font-sans font-semibold ${t.side === 'BUY' ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                      {t.side}
                    </td>
                    <td className="py-2.5 px-4 text-right">{formatPrice(t.price)}</td>
                    <td className="py-2.5 px-4 text-right">{formatAmount(t.amount, 5)}</td>
                    <td className="py-2.5 px-4 text-right">{t.fee.toFixed(6)} {t.feeAsset}</td>
                    <td className="py-2.5 px-4 text-right font-sans text-slate-500 dark:text-slate-400">{t.role}</td>
                  </tr>
                ))}
                {userTrades.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center font-sans text-slate-500 dark:text-slate-400">
                      No executed trades yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'holdings' && (
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Coin</th>
                  <th className="py-2.5 px-4 font-medium text-right">Spot Available</th>
                  <th className="py-2.5 px-4 font-medium text-right">In Order</th>
                  <th className="py-2.5 px-4 font-medium text-right">Margin Collateral</th>
                  <th className="py-2.5 px-4 font-medium text-right">Margin Debt</th>
                  <th className="py-2.5 px-4 font-medium text-right">Est. USD Value</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
                {wallets.map((w) => {
                  const px = getUsdPrice(w.asset);
                  const totalQty = w.spotAvailable + w.spotLocked + w.marginCollateral - w.marginBorrowed;
                  return (
                    <tr key={w.asset} className="hover:bg-slate-50 dark:hover:bg-[#0F1624]">
                      <td className="py-2.5 px-4 font-sans font-bold">{w.asset}</td>
                      <td className="py-2.5 px-4 text-right">{formatAmount(w.spotAvailable, 6)}</td>
                      <td className="py-2.5 px-4 text-right text-slate-500 dark:text-slate-400">{formatAmount(w.spotLocked, 6)}</td>
                      <td className="py-2.5 px-4 text-right">{formatAmount(w.marginCollateral, 6)}</td>
                      <td className="py-2.5 px-4 text-right text-[#F43F5E]">{formatAmount(w.marginBorrowed, 6)}</td>
                      <td className="py-2.5 px-4 text-right">${(totalQty * px).toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right font-sans">
                        <button
                          onClick={() => navigate('/assets/deposit')}
                          className="text-[#0284C7] dark:text-[#38BDF8] hover:underline mr-3"
                        >
                          Deposit
                        </button>
                        <button
                          onClick={() => navigate('/assets/spot')}
                          className="text-slate-500 dark:text-slate-400 hover:text-[#E2E8F0]"
                        >
                          Wallet
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
