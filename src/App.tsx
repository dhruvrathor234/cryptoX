import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExchangeProvider, useExchange } from './context/ExchangeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { AuthGatePage } from './pages/AuthGatePage';
import { HomePage } from './pages/HomePage';
import { MarketsPage } from './pages/MarketsPage';
import { TradePage } from './pages/TradePage';
import { BuyCryptoPage } from './pages/BuyCryptoPage';
import { SwapPage } from './pages/SwapPage';
import { EarnPage, FuturesPage, SquarePage } from './pages/FuturesEarnPage';
import { AccountLayout } from './pages/AccountLayout';
import { DashboardPage } from './pages/DashboardPage';
import { AssetsPage } from './pages/AssetsPage';
import { OrdersPage } from './pages/OrdersPage';
import { AccountSecurityPage } from './pages/AccountSecurityPage';

const RouterView: React.FC = () => {
  const { route, firebaseUser, authLoading } = useExchange();

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-[#F8FAFC] dark:bg-[#080C14]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#22D3EE] border-t-transparent animate-spin mx-auto" />
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Verifying authenticated CryptoX session...
          </div>
        </div>
      </div>
    );
  }

  // Mandatory Sign-In & Email Verification Gate: Users must authenticate with a verified email before opening any exchange page
  if (!firebaseUser || !firebaseUser.emailVerified) {
    return <AuthGatePage />;
  }

  if (route === '/') return <HomePage />;
  if (route === '/markets') return <MarketsPage />;
  if (route === '/trade') return <TradePage />;
  if (route === '/buy-crypto') return <BuyCryptoPage initialTab="buy" />;
  if (route === '/convert') return <BuyCryptoPage initialTab="convert" />;
  if (route === '/swap') return <SwapPage />;
  if (route === '/futures') return <FuturesPage />;
  if (route === '/earn') return <EarnPage />;
  if (route === '/square') return <SquarePage />;

  // Account, Wallet, & Orders Suite with Persistent Left Sidebar
  return (
    <AccountLayout>
      {route === '/dashboard' && <DashboardPage />}
      {route === '/assets/overview' && <AssetsPage view="overview" />}
      {route === '/assets/spot' && <AssetsPage view="spot" />}
      {route === '/assets/margin' && <AssetsPage view="margin" />}
      {route === '/assets/funding' && <AssetsPage view="funding" />}
      {route === '/assets/deposit' && <AssetsPage view="deposit" />}
      {route === '/assets/withdraw' && <AssetsPage view="withdraw" />}
      {route === '/orders/assets' && <OrdersPage view="assets" />}
      {route === '/orders/spot' && <OrdersPage view="spot" />}
      {route === '/orders/margin' && <OrdersPage view="margin" />}
      {route === '/orders/convert' && <OrdersPage view="convert" />}
      {route === '/account/identification' && <AccountSecurityPage view="identification" />}
      {route === '/account/security' && <AccountSecurityPage view="security" />}
      {route === '/account/api' && <AccountSecurityPage view="api" />}
      {route === '/account/custody' && <AccountSecurityPage view="custody" />}
    </AccountLayout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ExchangeProvider>
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#080C14] text-slate-900 dark:text-[#E2E8F0]">
          <Navbar />
          <div className="flex-1">
            <RouterView />
          </div>
          <Footer />
          <ToastContainer />
        </div>
      </ExchangeProvider>
    </ErrorBoundary>
  );
}
