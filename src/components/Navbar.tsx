import React, { useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  CreditCard,
  Download,
  KeyRound,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { ExchangeRoute, useExchange } from '../context/ExchangeContext';
import { CoinIcon, CryptoXLogo } from './CoinIcon';
import { formatPrice } from '../lib/formatters';

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    theme,
    toggleTheme,
    firebaseUser,
    userProfile,
    login,
    logout,
    tickers,
    searchOpen,
    setSearchOpen,
    setActivePair,
    setActiveTradeMode,
  } = useExchange();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTickers = tickers.filter(
    (t) =>
      t.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isVerifiedUser = Boolean(firebaseUser && firebaseUser.emailVerified);

  const handleNav = (r: ExchangeRoute, pair?: string, mode?: 'spot' | 'cross' | 'isolated') => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(r, { pair, mode });
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-[#1E293B] bg-white/95 dark:bg-[#080C14]/95 backdrop-blur-sm px-4 lg:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Brand + (Authenticated & Verified) Navigation Links */}
        <div className="flex items-center gap-8 min-w-0">
          <button
            onClick={() => (isVerifiedUser ? handleNav('/') : void login())}
            className="flex items-center gap-2.5 shrink-0 focus:outline-none cursor-pointer"
          >
            <CryptoXLogo className="w-7 h-7" />
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-[#E2E8F0] whitespace-nowrap">
              CRYPTOX
            </span>
          </button>

          {isVerifiedUser && (
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
              <button
                onClick={() => handleNav('/dashboard')}
                className={`whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors ${
                  route === '/dashboard' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                }`}
              >
                Dashboard
              </button>

              <button
                onClick={() => handleNav('/markets')}
                className={`whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors ${
                  route === '/markets' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                }`}
              >
                Markets
              </button>

              {/* Trade Mega-Menu */}
              <div
                className="relative"
                onMouseEnter={() => setOpenMenu('trade')}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  onClick={() => handleNav('/trade', undefined, 'spot')}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors py-4 ${
                    route === '/trade' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                  }`}
                >
                  <span>Trade</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {openMenu === 'trade' && (
                  <div className="absolute left-0 top-full w-[480px] rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-2xl p-4 grid grid-cols-2 gap-3 z-50">
                    <div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2 pb-2">
                        Exchange &amp; Liquidity
                      </div>
                      <button
                        onClick={() => handleNav('/trade', 'BTC/USDT', 'spot')}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] flex items-start gap-3 transition-colors"
                      >
                        <LineChart className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Spot Terminal</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Live charts &amp; order books</div>
                        </div>
                      </button>
                      <button
                        onClick={() => handleNav('/trade', 'BTC/USDT', 'cross')}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] flex items-start gap-3 transition-colors"
                      >
                        <ArrowLeftRight className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">
                            Margin (Cross 3x / Isolated 5x)
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Collateralized margin overview</div>
                        </div>
                      </button>
                      <button
                        onClick={() => handleNav('/swap')}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] flex items-start gap-3 transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-[#10B981] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">
                            Web3 DEX Swap
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">MetaMask PancakeSwap &amp; Uniswap</div>
                        </div>
                      </button>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2 pb-2">
                        Quick Markets &amp; API
                      </div>
                      <button
                        onClick={() => handleNav('/buy-crypto')}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] flex items-start gap-3 transition-colors"
                      >
                        <Wallet className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Buy &amp; On-Ramp</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Instant Web3 asset acquisition</div>
                        </div>
                      </button>
                      <button
                        onClick={() => handleNav('/account/api')}
                        className="w-full text-left p-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] flex items-start gap-3 transition-colors"
                      >
                        <KeyRound className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">Trading APIs</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Scoped programmatic keys</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => handleNav('/swap')}
                className={`whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors ${
                  route === '/swap' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                }`}
              >
                DEX Swap
              </button>

              <button
                onClick={() => handleNav('/futures')}
                className={`whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors ${
                  route === '/futures' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                }`}
              >
                Futures
              </button>

              <button
                onClick={() => handleNav('/earn')}
                className={`whitespace-nowrap shrink-0 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors ${
                  route === '/earn' ? 'text-[#0284C7] dark:text-[#38BDF8] font-semibold' : ''
                }`}
              >
                Earn
              </button>
            </nav>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isVerifiedUser && firebaseUser ? (
            <>
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#162032] transition-colors"
                title="Search Markets (Ctrl+K)"
                aria-label="Search markets"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                onClick={() => handleNav('/assets/deposit')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Deposit</span>
              </button>

              <button
                onClick={() => handleNav('/assets/overview')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162032] whitespace-nowrap shrink-0 transition-colors"
              >
                <Wallet className="w-4 h-4 text-slate-400" />
                <span>Assets</span>
              </button>

              {/* Profile Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setOpenMenu('account')}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  onClick={() => handleNav('/dashboard')}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#162032] transition-colors"
                >
                  {firebaseUser.photoURL ? (
                    <img
                      src={firebaseUser.photoURL}
                      alt={userProfile?.displayName || 'Trader'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 dark:ring-[#1E293B]"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#22D3EE] text-[#04131D] text-xs font-bold flex items-center justify-center">
                      {(userProfile?.displayName || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {openMenu === 'account' && (
                  <div className="absolute right-0 top-full w-64 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-2xl p-2 z-50">
                    <div className="px-3 py-2.5 border-b border-slate-200 dark:border-[#1E293B] mb-1">
                      <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0] truncate">
                        {userProfile?.displayName || firebaseUser.email}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        UID {userProfile?.cryptoxUid || '—'} · {userProfile?.kycStatus || 'Unverified'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleNav('/dashboard')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <LayoutDashboard className="w-4 h-4 text-slate-400" />
                      <span>Dashboard</span>
                    </button>
                    <button
                      onClick={() => handleNav('/assets/overview')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <Wallet className="w-4 h-4 text-slate-400" />
                      <span>Assets</span>
                    </button>
                    <button
                      onClick={() => handleNav('/orders/spot')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <LineChart className="w-4 h-4 text-slate-400" />
                      <span>Orders</span>
                    </button>
                    <button
                      onClick={() => handleNav('/account/identification')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <UserCheck className="w-4 h-4 text-slate-400" />
                      <span>Identification</span>
                    </button>
                    <button
                      onClick={() => handleNav('/account/security')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                      <span>Security</span>
                    </button>
                    <button
                      onClick={() => handleNav('/account/api')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                    >
                      <KeyRound className="w-4 h-4 text-slate-400" />
                      <span>API Management</span>
                    </button>
                    <div className="border-t border-slate-200 dark:border-[#1E293B] mt-1 pt-1">
                      <button
                        onClick={() => {
                          setOpenMenu(null);
                          void logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#F43F5E] hover:bg-slate-100 dark:hover:bg-[#162032] text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : firebaseUser ? (
            <button
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1E293B] hover:border-[#F43F5E] text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              onClick={() => void login()}
              className="px-4 py-2 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-[#162032] transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isVerifiedUser && (
            <button
              onClick={() => setMobileOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-[#E2E8F0]"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </header>

      {/* Mobile Navigation Drawer (Authenticated & Verified only) */}
      {isVerifiedUser && mobileOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => handleNav('/dashboard')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Dashboard
            </button>
            <button onClick={() => handleNav('/markets')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Markets
            </button>
            <button onClick={() => handleNav('/trade', 'BTC/USDT', 'spot')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Spot Terminal
            </button>
            <button onClick={() => handleNav('/swap')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-semibold text-[#0284C7] dark:text-[#38BDF8] text-left">
              DEX Swap (MetaMask)
            </button>
            <button onClick={() => handleNav('/assets/overview')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Assets Wallet
            </button>
            <button onClick={() => handleNav('/buy-crypto')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Buy Crypto
            </button>
            <button onClick={() => handleNav('/futures')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Futures
            </button>
            <button onClick={() => handleNav('/earn')} className="p-2.5 rounded-lg bg-slate-100 dark:bg-[#162032] text-sm font-medium text-left">
              Earn
            </button>
          </div>
        </div>
      )}

      {/* Global Pair Search Modal (Authenticated & Verified only) */}
      {isVerifiedUser && searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#1E293B]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search trading pair (e.g. BTC/USDT, SOL, ETH)..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-[#E2E8F0] placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E293B]/60">
              {filteredTickers.map((t) => (
                <button
                  key={t.symbol}
                  onClick={() => {
                    setActivePair(t.symbol);
                    setActiveTradeMode('spot');
                    setSearchOpen(false);
                    navigate('/trade', { pair: t.symbol, mode: 'spot' });
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-[#162032] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <CoinIcon asset={t.baseAsset} size={24} />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-[#E2E8F0]">{t.symbol}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{t.name}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-medium text-slate-900 dark:text-[#E2E8F0]">
                      {formatPrice(t.price, t.tickSize)}
                    </div>
                    <div className={`text-xs ${t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
                      {t.changePercent24h >= 0 ? '+' : ''}
                      {t.changePercent24h.toFixed(2)}%
                    </div>
                  </div>
                </button>
              ))}
              {filteredTickers.length === 0 && (
                <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No matching markets found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
