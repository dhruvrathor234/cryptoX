import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon, CryptoXLogo } from '../components/CoinIcon';
import { formatCompactUsd, formatPrice } from '../lib/formatters';

export const AuthGatePage: React.FC = () => {
  const {
    firebaseUser,
    login,
    loginWithEmail,
    registerWithEmailAccount,
    resetPasswordForEmail,
    resendVerification,
    refreshVerificationStatus,
    logout,
    tickers,
  } = useExchange();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const benchmarkTickers = useMemo(() => {
    const preferred = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT', 'XRP/USDT'];
    const map = new Map(tickers.map((t) => [t.symbol, t]));
    return preferred
      .map((s) => map.get(s))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [tickers]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await login();
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (!email.trim() || !password) {
      setAuthError('Enter your email address and password.');
      return;
    }

    if (mode === 'signup') {
      if (displayName.trim().length < 2) {
        setAuthError('Enter your full name or trading alias (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'signin'
          ? await loginWithEmail(email, password)
          : await registerWithEmailAccount(displayName, email, password);

      if (!res.ok && res.error) {
        setAuthError(res.error);
      } else if (res.needsVerification) {
        setAuthNotice('A verification link was sent to your inbox. Verify your email, then click Continue.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Enter your email address above first, then click Forgot password.');
      return;
    }
    const res = await resetPasswordForEmail(email);
    if (!res.ok && res.error) {
      setAuthError(res.error);
    } else {
      setAuthNotice(`Password reset link sent to ${email.trim()}.`);
    }
  };

  const pendingEmailVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] dark:bg-[#080C14] text-slate-900 dark:text-[#E2E8F0] flex items-center">
      <div className="w-full max-w-[1280px] mx-auto px-4 lg:px-10 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Brand Value, Security Spec & Live Benchmark Pulse */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                <span>Authenticated Custody</span>
                <span aria-hidden="true">·</span>
                <span>Non-Custodial Web3 DEX</span>
                <span aria-hidden="true">·</span>
                <span>Real-Time Books</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-balance">
                Institutional Crypto
                <br />
                <span className="text-[#0284C7] dark:text-[#38BDF8]">Execution &amp; Custody</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                Sign in with Google or your verified email to unlock isolated Spot, Margin, and Funding wallets, real-time WebSocket price alerts, and non-custodial MetaMask DEX swaps.
              </p>
            </div>

            {/* Live Market Benchmark Pulse (Read-only Preview) */}
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-[#1E293B] flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-[#E2E8F0]">
                  Live Market Benchmarks
                </span>
                <span className="text-[11px] font-mono text-[#10B981]">Real-Time Stream</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1E293B]">
                    <tr>
                      <th className="py-2.5 px-5 font-medium">Asset</th>
                      <th className="py-2.5 px-4 font-medium text-right">Last Price</th>
                      <th className="py-2.5 px-4 font-medium text-right">24h Change</th>
                      <th className="py-2.5 px-5 font-medium text-right">24h Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/70 font-mono tabular-nums">
                    {benchmarkTickers.map((t) => (
                      <tr key={t.symbol} className="hover:bg-slate-50 dark:hover:bg-[#162032]/50 transition-colors">
                        <td className="py-3 px-5 font-sans">
                          <div className="flex items-center gap-2.5">
                            <CoinIcon asset={t.baseAsset} size={22} />
                            <div>
                              <span className="font-bold text-slate-900 dark:text-[#E2E8F0]">{t.baseAsset}</span>
                              <span className="text-slate-400 ml-1.5 text-[11px]">{t.name}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold">
                          ${formatPrice(t.price, t.tickSize)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold ${
                            t.changePercent24h >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
                          }`}
                        >
                          {t.changePercent24h >= 0 ? '+' : ''}
                          {t.changePercent24h.toFixed(2)}%
                        </td>
                        <td className="py-3 px-5 text-right text-slate-500 dark:text-slate-400">
                          {formatCompactUsd(t.quoteVolume24h)}
                        </td>
                      </tr>
                    ))}
                    {benchmarkTickers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400 font-sans">
                          Connecting to live exchange market feed...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Dual Auth Card OR Pending Email Verification View */}
          <div className="lg:col-span-5 flex items-center">
            {pendingEmailVerification && firebaseUser ? (
              <div className="w-full rounded-2xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-7 sm:p-9 space-y-6">
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-[#22D3EE]/15 text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
                    <Mail className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight pt-2">
                    Verify your email address
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    We sent a verification link to{' '}
                    <span className="font-semibold text-slate-900 dark:text-[#E2E8F0]">
                      {firebaseUser.email}
                    </span>
                    . Confirm your email to protect your custody ledger and unlock the exchange.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={async () => {
                      setVerifying(true);
                      try {
                        await refreshVerificationStatus();
                      } finally {
                        setVerifying(false);
                      }
                    }}
                    className="w-full h-11 px-5 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                    <span>{verifying ? 'Checking Verification...' : "I've Verified — Enter CryptoX"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={resending}
                    onClick={async () => {
                      setResending(true);
                      try {
                        await resendVerification();
                      } finally {
                        setResending(false);
                      }
                    }}
                    className="w-full h-10 px-4 rounded-lg border border-slate-200 dark:border-[#1E293B] hover:border-[#38BDF8] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {resending ? 'Sending Link...' : 'Resend Verification Email'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="w-full h-9 text-xs text-slate-500 dark:text-slate-400 hover:text-[#F43F5E] transition-colors cursor-pointer"
                  >
                    Use a Different Account / Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-2xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-7 sm:p-8 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CryptoXLogo className="w-7 h-7" />
                      <span className="font-display text-lg font-extrabold tracking-tight">CRYPTOX</span>
                    </div>
                    <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#162032] text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signin');
                          setAuthError(null);
                          setAuthNotice(null);
                        }}
                        className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                          mode === 'signin'
                            ? 'bg-white dark:bg-[#0F1624] text-[#0284C7] dark:text-[#38BDF8] shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup');
                          setAuthError(null);
                          setAuthNotice(null);
                        }}
                        className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                          mode === 'signup'
                            ? 'bg-white dark:bg-[#0F1624] text-[#0284C7] dark:text-[#38BDF8] shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight pt-2">
                    {mode === 'signin' ? 'Sign in to access exchange' : 'Create your CryptoX account'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sign in with Email &amp; Password or continue instantly with Google.
                  </p>
                </div>

                {authError && (
                  <div className="rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3.5 py-2.5 text-xs text-[#F43F5E] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{authError}</span>
                  </div>
                )}

                {authNotice && (
                  <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-3.5 py-2.5 text-xs text-[#10B981] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{authNotice}</span>
                  </div>
                )}

                <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
                  {mode === 'signup' && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Full Name / Alias
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="e.g. Aryan Sharma"
                          className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-100 dark:bg-[#162032] border border-transparent focus:border-[#38BDF8] text-sm focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-100 dark:bg-[#162032] border border-transparent focus:border-[#38BDF8] text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => void handleForgotPassword()}
                          className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'signup' ? 'Min. 6 characters' : 'Enter password'}
                        className="w-full h-10 pl-9 pr-10 rounded-lg bg-slate-100 dark:bg-[#162032] border border-transparent focus:border-[#38BDF8] text-sm focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-[#E2E8F0]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || googleLoading}
                    className="w-full h-11 px-5 rounded-lg bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      {submitting
                        ? mode === 'signin'
                          ? 'Signing In...'
                          : 'Creating Account...'
                        : mode === 'signin'
                          ? 'Sign In with Email'
                          : 'Create Account & Verify Email'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200 dark:border-[#1E293B]" />
                  <span className="shrink mx-3 text-[11px] font-semibold text-slate-400">OR</span>
                  <div className="flex-grow border-t border-slate-200 dark:border-[#1E293B]" />
                </div>

                <button
                  type="button"
                  disabled={googleLoading || submitting}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full h-11 px-5 rounded-lg border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#162032] hover:border-[#38BDF8] disabled:opacity-60 text-slate-900 dark:text-[#E2E8F0] text-sm font-semibold transition-colors flex items-center justify-center gap-3 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>{googleLoading ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
                </button>

                <div className="border-t border-slate-100 dark:border-[#1E293B] pt-4 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-start gap-2">
                    <Wallet className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                    <span>Real On-Chain MetaMask DEX Swaps (BSC, Arbitrum, Ethereum) &amp; Custody Ledger</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>Protected by Verified Email Identity, TOTP 2FA &amp; Withdrawal Whitelists</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
