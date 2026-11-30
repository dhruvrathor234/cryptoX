import React from 'react';
import { useExchange } from '../context/ExchangeContext';
import { CryptoXLogo } from './CoinIcon';

export const Footer: React.FC = () => {
  const { navigate, theme, toggleTheme, firebaseUser, login } = useExchange();

  if (!firebaseUser || !firebaseUser.emailVerified) {
    return (
      <footer className="border-t border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#080C14] text-slate-500 dark:text-slate-400 py-6 px-4 lg:px-10">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <CryptoXLogo className="w-5 h-5" />
            <span className="font-display font-bold text-slate-900 dark:text-[#E2E8F0]">CRYPTOX</span>
            <span aria-hidden="true">·</span>
            <span>Digital asset trading carries market risk.</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => void login()}
              className="text-[#0284C7] dark:text-[#38BDF8] font-semibold hover:underline"
            >
              Sign In to Continue
            </button>
            <button
              onClick={toggleTheme}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#1E293B] text-slate-700 dark:text-slate-300 hover:border-[#38BDF8] transition-colors"
            >
              Theme: {theme === 'dark' ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#080C14] text-slate-500 dark:text-slate-400 pt-12 pb-8 px-4 lg:px-10">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 pb-10 border-b border-slate-200 dark:border-[#1E293B]">
          <div className="col-span-2 md:col-span-1 space-y-4">
            <div className="flex items-center gap-2">
              <CryptoXLogo className="w-6 h-6" />
              <span className="font-display text-base font-extrabold text-slate-900 dark:text-[#E2E8F0]">CRYPTOX</span>
            </div>
            <div className="space-y-2 text-xs">
              <div>USD · $</div>
              <button
                onClick={toggleTheme}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#1E293B] text-slate-800 dark:text-[#E2E8F0] hover:border-[#38BDF8] transition-colors"
              >
                Theme: {theme === 'dark' ? 'Dark' : 'Light'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Account</div>
            <button onClick={() => navigate('/dashboard')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Portfolio Dashboard</button>
            <button onClick={() => navigate('/account/security')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Security Center</button>
            <button onClick={() => navigate('/square')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Announcements</button>
            <button onClick={() => navigate('/account/identification')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Compliance &amp; KYC</button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Execution</div>
            <button onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: 'spot' })} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Spot Exchange</button>
            <button onClick={() => navigate('/trade', { pair: 'BTC/USDT', mode: 'cross' })} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Margin Trading</button>
            <button onClick={() => navigate('/swap')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Web3 DEX Swap</button>
            <button onClick={() => navigate('/futures')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Futures</button>
            <button onClick={() => navigate('/earn')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Simple Earn</button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Wallets &amp; Orders</div>
            <button onClick={() => navigate('/assets/overview')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Wallet Overview</button>
            <button onClick={() => navigate('/assets/deposit')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Deposit Crypto</button>
            <button onClick={() => navigate('/assets/withdraw')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Withdraw Crypto</button>
            <button onClick={() => navigate('/orders/spot')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Order &amp; Swap History</button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Security &amp; API</div>
            <button onClick={() => navigate('/account/security')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">2FA &amp; Anti-Phishing</button>
            <button onClick={() => navigate('/account/api')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">API Management</button>
            <button onClick={() => navigate('/markets')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Market Screener</button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Buy Crypto</div>
            <button onClick={() => navigate('/buy-crypto')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">Buy via MetaMask DEX</button>
            <button onClick={() => navigate('/convert')} className="block hover:text-[#0284C7] dark:hover:text-[#38BDF8]">On-Chain Token Swap</button>
          </div>
        </div>

        <div className="pt-6 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 space-y-2">
          <p>
            Risk Warning: Digital asset prices are subject to high market risk and price volatility. Non-custodial DEX swaps settle directly on external EVM liquidity pools through your connected MetaMask wallet.
          </p>
          <p className="text-slate-600 dark:text-slate-400">CryptoX © 2026</p>
        </div>
      </div>
    </footer>
  );
};
