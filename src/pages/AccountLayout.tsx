import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { ExchangeRoute, useExchange } from '../context/ExchangeContext';

export const AccountLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, navigate, firebaseUser, authLoading, login, isAdmin, withdrawalRequests } = useExchange();
  const [assetsOpen, setAssetsOpen] = useState(true);
  const [ordersOpen, setOrdersOpen] = useState(true);
  const [accountOpen, setAccountOpen] = useState(true);
  const pendingWithdrawals = isAdmin
    ? withdrawalRequests.filter((w) => w.status === 'PENDING').length
    : 0;

  const linkClass = (r: ExchangeRoute) =>
    `w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
      route === r
        ? 'bg-sky-50 dark:bg-[#162032] text-[#0284C7] dark:text-[#38BDF8] font-semibold'
        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#0F1624]'
    }`;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] dark:bg-[#080C14] flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#080C14] p-3.5 space-y-1.5 shrink-0">
        <button onClick={() => navigate('/dashboard')} className={linkClass('/dashboard')}>
          <span className="inline-flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </span>
        </button>

        {/* Assets Group */}
        <div className="pt-1">
          <button
            onClick={() => setAssetsOpen((o) => !o)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#0F1624] rounded-lg"
          >
            <span className="inline-flex items-center gap-2.5">
              <Wallet className="w-4 h-4 text-slate-400" />
              Assets
            </span>
            {assetsOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
          </button>
          {assetsOpen && (
            <div className="pl-6 space-y-0.5 mt-0.5">
              <button onClick={() => navigate('/assets/overview')} className={linkClass('/assets/overview')}>Overview</button>
              <button onClick={() => navigate('/assets/spot')} className={linkClass('/assets/spot')}>Spot</button>
              <button onClick={() => navigate('/assets/margin')} className={linkClass('/assets/margin')}>Margin</button>
              <button onClick={() => navigate('/assets/funding')} className={linkClass('/assets/funding')}>Funding</button>
              <button onClick={() => navigate('/assets/deposit')} className={linkClass('/assets/deposit')}>Deposit</button>
              <button onClick={() => navigate('/assets/withdraw')} className={linkClass('/assets/withdraw')}>Withdraw</button>
            </div>
          )}
        </div>

        {/* Orders Group */}
        <div className="pt-1">
          <button
            onClick={() => setOrdersOpen((o) => !o)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#0F1624] rounded-lg"
          >
            <span className="inline-flex items-center gap-2.5">
              <ClipboardList className="w-4 h-4 text-slate-400" />
              Orders
            </span>
            {ordersOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
          </button>
          {ordersOpen && (
            <div className="pl-6 space-y-0.5 mt-0.5">
              <button onClick={() => navigate('/orders/assets')} className={linkClass('/orders/assets')}>Assets History</button>
              <button onClick={() => navigate('/orders/spot')} className={linkClass('/orders/spot')}>Spot Order</button>
              <button onClick={() => navigate('/orders/margin')} className={linkClass('/orders/margin')}>Margin Order</button>
              <button onClick={() => navigate('/orders/convert')} className={linkClass('/orders/convert')}>DEX Swap History</button>
            </div>
          )}
        </div>

        {/* Account Group */}
        <div className="pt-1">
          <button
            onClick={() => setAccountOpen((o) => !o)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#0F1624] rounded-lg"
          >
            <span className="inline-flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 text-slate-400" />
              Account
            </span>
            {accountOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
          </button>
          {accountOpen && (
            <div className="pl-6 space-y-0.5 mt-0.5">
              <button onClick={() => navigate('/account/identification')} className={linkClass('/account/identification')}>Identification</button>
              <button onClick={() => navigate('/account/security')} className={linkClass('/account/security')}>Security</button>
              <button onClick={() => navigate('/account/api')} className={linkClass('/account/api')}>API Management</button>
              <button onClick={() => navigate('/account/custody')} className={linkClass('/account/custody')}>
                <span>Exchange Custody</span>
                {isAdmin && (
                  <span className="text-[10px] font-bold font-mono text-[#0284C7] dark:text-[#38BDF8]">
                    {pendingWithdrawals > 0 ? `${pendingWithdrawals} Pending` : 'Admin'}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Account Viewport */}
      <main className="flex-1 min-w-0 p-4 lg:p-8">
        {authLoading ? (
          <div className="max-w-4xl mx-auto py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading CryptoX account state...
          </div>
        ) : !firebaseUser ? (
          <div className="max-w-md mx-auto my-12 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-8 text-center space-y-4">
            <ShieldCheck className="w-10 h-10 text-[#38BDF8] mx-auto" />
            <h2 className="font-display text-xl font-bold">Sign in to CryptoX</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Authenticate with Google to access your wallets, deposits, withdrawals, and account security settings.
            </p>
            <button
              onClick={() => void login()}
              className="w-full h-11 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-sm font-bold transition-colors"
            >
              Continue with Google
            </button>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">{children}</div>
        )}
      </main>
    </div>
  );
};
