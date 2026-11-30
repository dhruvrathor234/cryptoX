import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ShieldAlert, ShieldCheck, Wallet } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { formatAmount, formatRawPrice } from '../lib/formatters';
import { DexSwapWidget } from './DexSwapWidget';
import type { OrderType, TradeMode } from '../types/exchange';

export const OrderEntryPanel: React.FC = () => {
  const {
    activeTicker,
    activeTradeMode,
    setActiveTradeMode,
    clickedPrice,
    setClickedPrice,
    firebaseUser,
    userProfile,
    login,
    wallets,
    marginEquityUsd,
    marginDebtUsd,
    marginLevel,
    placeOrder,
    marginBorrow,
    marginRepay,
    navigate,
  } = useExchange();

  const [executionTab, setExecutionTab] = useState<'dex' | TradeMode>('dex');
  const [orderType, setOrderType] = useState<OrderType>('LIMIT');
  const [buyPrice, setBuyPrice] = useState('');
  const [buyStopPrice, setBuyStopPrice] = useState('');
  const [buyAmount, setBuyAmount] = useState('');
  const [buyPct, setBuyPct] = useState(0);

  const [sellPrice, setSellPrice] = useState('');
  const [sellStopPrice, setSellStopPrice] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [sellPct, setSellPct] = useState(0);

  const [submitting, setSubmitting] = useState<'BUY' | 'SELL' | null>(null);
  const [borrowModalOpen, setBorrowModalOpen] = useState<'borrow' | 'repay' | null>(null);
  const [borrowAsset, setBorrowAsset] = useState('USDT');
  const [borrowAmt, setBorrowAmt] = useState('');

  const baseAsset = activeTicker?.baseAsset || 'BTC';
  const quoteAsset = activeTicker?.quoteAsset || 'USDT';
  const livePrice = activeTicker?.price || 0;
  const tickSize = activeTicker?.tickSize || 0.01;
  const leverage = activeTradeMode === 'spot' ? 1 : activeTradeMode === 'cross' ? 3 : 5;

  // Sync default prices on pair change
  useEffect(() => {
    if (livePrice > 0) {
      const formatted = formatRawPrice(livePrice, tickSize);
      setBuyPrice(formatted);
      setSellPrice(formatted);
      setBuyStopPrice(formatted);
      setSellStopPrice(formatted);
      setBuyAmount('');
      setSellAmount('');
      setBuyPct(0);
      setSellPct(0);
    }
  }, [activeTicker?.symbol]);

  // Apply price clicked from OrderBook
  useEffect(() => {
    if (clickedPrice !== null && clickedPrice > 0) {
      const formatted = formatRawPrice(clickedPrice, tickSize);
      setBuyPrice(formatted);
      setSellPrice(formatted);
      setClickedPrice(null);
    }
  }, [clickedPrice, tickSize, setClickedPrice]);

  const baseWallet = wallets.find((w) => w.asset === baseAsset);
  const quoteWallet = wallets.find((w) => w.asset === quoteAsset);

  const avblQuote =
    activeTradeMode === 'spot'
      ? quoteWallet?.spotAvailable ?? 0
      : (quoteWallet?.marginCollateral ?? 0) * leverage;

  const avblBase =
    activeTradeMode === 'spot'
      ? baseWallet?.spotAvailable ?? 0
      : (baseWallet?.marginCollateral ?? 0) * leverage;

  const effectiveBuyPrice = orderType === 'MARKET' ? livePrice : parseFloat(buyPrice) || 0;
  const effectiveSellPrice = orderType === 'MARKET' ? livePrice : parseFloat(sellPrice) || 0;

  const buyTotal = (parseFloat(buyAmount) || 0) * effectiveBuyPrice;
  const sellTotal = (parseFloat(sellAmount) || 0) * effectiveSellPrice;

  const handleBuyPct = (pct: number) => {
    setBuyPct(pct);
    if (effectiveBuyPrice <= 0) return;
    const maxBuyQty = (avblQuote * (pct / 100)) / effectiveBuyPrice;
    setBuyAmount(maxBuyQty > 0 ? maxBuyQty.toFixed(5) : '');
  };

  const handleSellPct = (pct: number) => {
    setSellPct(pct);
    const qty = avblBase * (pct / 100);
    setSellAmount(qty > 0 ? qty.toFixed(5) : '');
  };

  const handleSubmit = async (side: 'BUY' | 'SELL', e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await login();
      return;
    }
    if (!activeTicker) return;
    setSubmitting(side);
    const qty = side === 'BUY' ? parseFloat(buyAmount) : parseFloat(sellAmount);
    const px = side === 'BUY' ? effectiveBuyPrice : effectiveSellPrice;
    const spx = side === 'BUY' ? parseFloat(buyStopPrice) || 0 : parseFloat(sellStopPrice) || 0;

    const ok = await placeOrder({
      symbol: activeTicker.symbol,
      tradeMode: activeTradeMode,
      side,
      type: orderType,
      price: px,
      stopPrice: spx,
      amount: qty,
      leverage,
    });

    if (ok) {
      if (side === 'BUY') {
        setBuyAmount('');
        setBuyPct(0);
      } else {
        setSellAmount('');
        setSellPct(0);
      }
    }
    setSubmitting(null);
  };

  const modeTabs: { id: 'dex' | TradeMode; label: string }[] = [
    { id: 'dex', label: 'Web3 DEX Swap' },
    { id: 'spot', label: 'Spot (Custody Safe)' },
    { id: 'cross', label: 'Cross 3x' },
    { id: 'isolated', label: 'Isolated 5x' },
  ];

  return (
    <div className="bg-white dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] rounded-sm p-3 flex flex-col gap-3">
      {/* Mode & Margin Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E293B] pb-2">
        <div className="flex flex-wrap items-center gap-1">
          {modeTabs.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setExecutionTab(m.id);
                if (m.id !== 'dex') setActiveTradeMode(m.id);
              }}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                executionTab === m.id
                  ? m.id === 'dex'
                    ? 'bg-[#22D3EE] text-[#04131D] font-bold'
                    : 'bg-slate-200 dark:bg-[#162032] text-slate-900 dark:text-[#E2E8F0]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
              }`}
            >
              {m.id === 'dex' && <Wallet className="w-3.5 h-3.5" />}
              {m.label}
            </button>
          ))}
        </div>

        {executionTab !== 'dex' && activeTradeMode !== 'spot' && (
          <div className="flex items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5 font-mono">
              <span className="text-slate-500 dark:text-slate-400">Margin Level:</span>
              <span
                className={
                  marginLevel >= 2
                    ? 'text-[#10B981] font-semibold'
                    : marginLevel >= 1.3
                      ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold'
                      : 'text-[#F43F5E] font-semibold'
                }
              >
                {marginDebtUsd > 0 ? marginLevel.toFixed(2) : '999.00'}
              </span>
            </div>
            <button
              onClick={() => setBorrowModalOpen('borrow')}
              className="px-2 py-1 rounded bg-slate-100 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] font-medium"
            >
              Borrow
            </button>
            <button
              onClick={() => setBorrowModalOpen('repay')}
              className="px-2 py-1 rounded bg-slate-100 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] font-medium"
            >
              Repay
            </button>
            <button
              onClick={() => navigate('/assets/margin')}
              className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8] hover:underline"
            >
              <ArrowLeftRight className="w-3 h-3" />
              Transfer
            </button>
          </div>
        )}
      </div>

      {executionTab === 'dex' ? (
        <DexSwapWidget compact preferredBaseAsset={baseAsset} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded bg-[#38BDF8]/10 border border-[#38BDF8]/30 text-[11px]">
            <div className="flex items-center gap-2 text-slate-900 dark:text-[#E2E8F0]">
              <ShieldCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
              <span>
                <strong>Treasury Protection Active:</strong> Internal house order-matching is disabled so custody reserves stay 100% backed. Buy &amp; sell live BTC (BTCB/WBTC), ETH, BNB, and SOL directly from your MetaMask USDT with real market P&amp;L via <strong>Web3 DEX Swap</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExecutionTab('dex')}
              className="font-bold text-[#0284C7] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
            >
              Switch to Web3 DEX Swap →
            </button>
          </div>

          {/* Order Type Selector */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs font-semibold">
              {(['LIMIT', 'MARKET', 'STOP_LIMIT'] as OrderType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`pb-1 border-b-2 transition-colors whitespace-nowrap ${
                    orderType === t
                      ? 'border-[#38BDF8] text-slate-900 dark:text-[#E2E8F0]'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
                  }`}
                >
                  {t === 'LIMIT' ? 'Limit' : t === 'MARKET' ? 'Market' : 'Stop Limit'}
                </button>
              ))}
            </div>
            {activeTradeMode !== 'spot' && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Collateral: ${marginEquityUsd.toFixed(2)} · Debt: ${marginDebtUsd.toFixed(2)}
              </div>
            )}
          </div>

          {firebaseUser && userProfile?.kycStatus === 'Unverified' && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#38BDF8]/10 border border-[#38BDF8]/30 text-[11px]">
              <span className="text-slate-900 dark:text-[#E2E8F0] font-medium">
                Complete KYC Verification to unlock live order execution.
              </span>
              <button
                type="button"
                onClick={() => navigate('/account/identification')}
                className="font-bold text-[#0284C7] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
              >
                Verify KYC →
              </button>
            </div>
          )}

          {firebaseUser && userProfile?.kycStatus !== 'Unverified' && avblQuote === 0 && avblBase === 0 && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-slate-100 dark:bg-[#162032]/60 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">No {quoteAsset} or {baseAsset} balance in {activeTradeMode === 'spot' ? 'Spot' : 'Margin'}.</span>
              <button
                type="button"
                onClick={() => navigate('/assets/deposit')}
                className="font-bold text-[#10B981] hover:underline whitespace-nowrap"
              >
                Deposit Crypto →
              </button>
            </div>
          )}

          {/* Dual Buy & Sell Order Forms */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* BUY FORM */}
        <form onSubmit={(e) => void handleSubmit('BUY', e)} className="space-y-2.5">
          {orderType === 'STOP_LIMIT' && (
            <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
              <span className="text-xs text-slate-500 dark:text-slate-400">Stop</span>
              <input
                type="number"
                step="any"
                value={buyStopPrice}
                onChange={(e) => setBuyStopPrice(e.target.value)}
                className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
              />
              <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
            </div>
          )}

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Price</span>
            {orderType === 'MARKET' ? (
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 px-2 flex-1 text-right">Market Price</span>
            ) : (
              <input
                type="number"
                step="any"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
              />
            )}
            {orderType !== 'MARKET' && (
              <button
                type="button"
                onClick={() => setBuyPrice(formatRawPrice(livePrice, tickSize))}
                className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] mr-1.5 hover:underline"
              >
                BBO
              </button>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
          </div>

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Amount</span>
            <input
              type="number"
              step="any"
              placeholder="0.00"
              value={buyAmount}
              onChange={(e) => setBuyAmount(e.target.value)}
              className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">{baseAsset}</span>
          </div>

          {/* Percentage Step Bar */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={100}
              step={25}
              value={buyPct}
              onChange={(e) => handleBuyPct(Number(e.target.value))}
              className="w-full accent-[#10B981] h-1 cursor-pointer"
              aria-label="Buy percentage"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
              {[0, 25, 50, 75, 100].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleBuyPct(p)}
                  className={buyPct === p ? 'text-[#10B981] font-semibold' : 'hover:text-[#E2E8F0]'}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total</span>
            <span className="text-xs font-mono tabular-nums text-slate-900 dark:text-[#E2E8F0]">
              {buyTotal > 0 ? buyTotal.toFixed(4) : '0.00'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-500 dark:text-slate-400">Avbl</span>
            <span className="text-slate-900 dark:text-[#E2E8F0] tabular-nums">
              {formatAmount(avblQuote, 4)} {quoteAsset}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting === 'BUY'}
            className="w-full h-10 rounded bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {firebaseUser ? (submitting === 'BUY' ? 'Executing...' : `Buy ${baseAsset}`) : `Sign In to Buy ${baseAsset}`}
          </button>
        </form>

        {/* SELL FORM */}
        <form onSubmit={(e) => void handleSubmit('SELL', e)} className="space-y-2.5">
          {orderType === 'STOP_LIMIT' && (
            <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
              <span className="text-xs text-slate-500 dark:text-slate-400">Stop</span>
              <input
                type="number"
                step="any"
                value={sellStopPrice}
                onChange={(e) => setSellStopPrice(e.target.value)}
                className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
              />
              <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
            </div>
          )}

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Price</span>
            {orderType === 'MARKET' ? (
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 px-2 flex-1 text-right">Market Price</span>
            ) : (
              <input
                type="number"
                step="any"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
              />
            )}
            {orderType !== 'MARKET' && (
              <button
                type="button"
                onClick={() => setSellPrice(formatRawPrice(livePrice, tickSize))}
                className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] mr-1.5 hover:underline"
              >
                BBO
              </button>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
          </div>

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] border border-transparent focus-within:border-[#38BDF8]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Amount</span>
            <input
              type="number"
              step="any"
              placeholder="0.00"
              value={sellAmount}
              onChange={(e) => setSellAmount(e.target.value)}
              className="w-full bg-transparent text-right text-xs font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none px-2"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">{baseAsset}</span>
          </div>

          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={100}
              step={25}
              value={sellPct}
              onChange={(e) => handleSellPct(Number(e.target.value))}
              className="w-full accent-[#F43F5E] h-1 cursor-pointer"
              aria-label="Sell percentage"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
              {[0, 25, 50, 75, 100].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSellPct(p)}
                  className={sellPct === p ? 'text-[#F43F5E] font-semibold' : 'hover:text-[#E2E8F0]'}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between h-9 px-3 rounded bg-slate-100 dark:bg-[#162032]">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total</span>
            <span className="text-xs font-mono tabular-nums text-slate-900 dark:text-[#E2E8F0]">
              {sellTotal > 0 ? sellTotal.toFixed(4) : '0.00'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{quoteAsset}</span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-500 dark:text-slate-400">Avbl</span>
            <span className="text-slate-900 dark:text-[#E2E8F0] tabular-nums">
              {formatAmount(avblBase, 6)} {baseAsset}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting === 'SELL'}
            className="w-full h-10 rounded bg-[#F43F5E] hover:bg-[#E11D48] disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {firebaseUser ? (submitting === 'SELL' ? 'Executing...' : `Sell ${baseAsset}`) : `Sign In to Sell ${baseAsset}`}
          </button>
        </form>
      </div>
        </>
      )}

      {/* Borrow / Repay Modal */}
      {borrowModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setBorrowModalOpen(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {borrowModalOpen === 'borrow' ? 'Borrow Margin Liquidity' : 'Repay Margin Debt'}
              </h3>
              <button onClick={() => setBorrowModalOpen(null)} className="text-xs text-slate-500 dark:text-slate-400">
                Close
              </button>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
              <span>Cross Margin hourly interest: 0.0012% · Max 3x leverage</span>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">Asset</label>
              <select
                value={borrowAsset}
                onChange={(e) => setBorrowAsset(e.target.value)}
                className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm"
              >
                <option value="USDT">USDT</option>
                <option value="BTC">BTC</option>
                <option value="ETH">ETH</option>
                <option value="SOL">SOL</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-500 dark:text-slate-400">Amount</label>
              <input
                type="number"
                step="any"
                value={borrowAmt}
                onChange={(e) => setBorrowAmt(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono"
              />
            </div>
            <button
              onClick={async () => {
                const amt = parseFloat(borrowAmt);
                if (!amt || amt <= 0) return;
                if (borrowModalOpen === 'borrow') {
                  await marginBorrow(borrowAsset, amt);
                } else {
                  await marginRepay(borrowAsset, amt);
                }
                setBorrowAmt('');
                setBorrowModalOpen(null);
              }}
              className="w-full h-10 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-sm font-bold"
            >
              Confirm {borrowModalOpen === 'borrow' ? 'Borrow' : 'Repay'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
