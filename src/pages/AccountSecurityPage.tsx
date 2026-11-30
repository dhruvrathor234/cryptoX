import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  KeyRound,
  Landmark,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useExchange } from '../context/ExchangeContext';
import {
  decimalToBaseUnits,
  encodeErc20TransferData,
  ERC20_CONTRACTS,
  EVM_CHAIN_CONFIG,
  formatTimestamp,
} from '../lib/formatters';
import { connectMetaMaskAccount, extractWalletErrorMessage } from '../lib/web3';
import type { KycDocumentType, WithdrawalRequest } from '../types/exchange';

export type AccountSubView = 'identification' | 'security' | 'api' | 'custody';

function getExplorerTxUrl(network: string, txHash: string): string {
  const n = network.toUpperCase();
  if (n === 'ETH') return `https://etherscan.io/tx/${txHash}`;
  if (n === 'BSC') return `https://bscscan.com/tx/${txHash}`;
  if (n === 'ARB') return `https://arbiscan.io/tx/${txHash}`;
  if (n === 'BTC') return `https://blockstream.info/tx/${txHash}`;
  return `https://etherscan.io/tx/${txHash}`;
}

export const AccountSecurityPage: React.FC<{ view: AccountSubView }> = ({ view }) => {
  const {
    userProfile,
    kycProfile,
    securitySettings,
    apiKeys,
    isAdmin,
    custodyConfig,
    withdrawalRequests,
    saveCustodyConfig,
    completeWithdrawalRequest,
    rejectWithdrawalRequest,
    updateSecurity,
    createApiKey,
    revokeApiKey,
    deleteApiKey,
    submitKyc,
    navigate,
    pushToast,
  } = useExchange();

  const [antiPhishInput, setAntiPhishInput] = useState('');
  const [show2faModal, setShow2faModal] = useState(false);

  // API Key creation state
  const [apiLabel, setApiLabel] = useState('');
  const [apiIp, setApiIp] = useState('');
  const [apiPerms, setApiPerms] = useState<string[]>(['READ_ONLY', 'SPOT_TRADE']);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  // Real KYC Form state
  const [fullName, setFullName] = useState(userProfile?.displayName || '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nationality, setNationality] = useState('');
  const [country, setCountry] = useState('');
  const [documentType, setDocumentType] = useState<KycDocumentType>('PASSPORT');
  const [documentNumber, setDocumentNumber] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [targetTier, setTargetTier] = useState<'Verified' | 'Verified Plus'>('Verified');
  const [submittingKyc, setSubmittingKyc] = useState(false);
  const [editingKyc, setEditingKyc] = useState(false);

  // Custody wallet admin form state
  const [evmInput, setEvmInput] = useState(custodyConfig.evmAddress || '');
  const [btcInput, setBtcInput] = useState(custodyConfig.btcAddress || '');
  const [savingCustody, setSavingCustody] = useState(false);

  // Admin 1-Click Withdrawal Payout Queue state
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [manualTxInputs, setManualTxInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setEvmInput(custodyConfig.evmAddress || '');
    setBtcInput(custodyConfig.btcAddress || '');
  }, [custodyConfig.evmAddress, custodyConfig.btcAddress]);

  useEffect(() => {
    if (kycProfile) {
      setFullName(kycProfile.fullName);
      setDateOfBirth(kycProfile.dateOfBirth);
      setNationality(kycProfile.nationality);
      setCountry(kycProfile.country);
      setDocumentType(kycProfile.documentType);
      setAddressLine(kycProfile.addressLine);
      setCity(kycProfile.city);
      setPostalCode(kycProfile.postalCode);
      setTargetTier(kycProfile.tier === 'Verified Plus' ? 'Verified Plus' : 'Verified');
    } else if (userProfile) {
      setFullName(userProfile.displayName || '');
      if (userProfile.country && userProfile.country !== 'Pending') {
        setCountry(userProfile.country);
      }
    }
  }, [kycProfile, userProfile]);

  if (view === 'identification') {
    const status = userProfile?.kycStatus || 'Unverified';
    const isUnverified = status === 'Unverified';
    const isPlus = status === 'Verified Plus';
    const showForm = isUnverified || editingKyc;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Identification (KYC Verification)</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Complete identity and residential verification to unlock live Spot/Margin trading and crypto withdrawals.
            </p>
          </div>
          {!isUnverified && !editingKyc && (
            <button
              onClick={() => {
                setTargetTier('Verified Plus');
                setEditingKyc(true);
              }}
              className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
            >
              {isPlus ? 'Update KYC Details' : 'Upgrade to Verified Plus'}
            </button>
          )}
        </div>

        {/* Status Summary Strip */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {isUnverified ? (
              <ShieldAlert className="w-10 h-10 text-[#0284C7] dark:text-[#38BDF8]" />
            ) : (
              <UserCheck className="w-10 h-10 text-[#10B981]" />
            )}
            <div>
              <div className="text-lg font-bold">{userProfile?.displayName}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                UID {userProfile?.cryptoxUid} · Status:{' '}
                <span className={`font-semibold ${isUnverified ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#10B981]'}`}>
                  {status}
                </span>
              </div>
            </div>
          </div>

          {!isUnverified && (
            <button
              onClick={() => navigate('/assets/deposit')}
              className="px-4 py-2 rounded-md bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
            >
              Deposit Crypto Now →
            </button>
          )}
        </div>

        {/* Real KYC Submission Form or Verified Profile */}
        {showForm ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmittingKyc(true);
              const ok = await submitKyc({
                fullName,
                dateOfBirth,
                nationality,
                country,
                documentType,
                documentNumber,
                addressLine,
                city,
                postalCode,
                tier: targetTier,
              });
              if (ok) {
                setDocumentNumber('');
                setEditingKyc(false);
              }
              setSubmittingKyc(false);
            }}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E293B] pb-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <FileCheck2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                <span>Identity &amp; Document Verification</span>
              </div>
              {editingKyc && (
                <button
                  type="button"
                  onClick={() => setEditingKyc(false)}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:underline"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Legal Full Name (as on ID)</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full legal name"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Date of Birth (18+ required)</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Nationality</label>
                <input
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="e.g. India, United States, UAE"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Country / Region of Residence</label>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. India, Singapore, Germany"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Government ID Type</label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as KycDocumentType)}
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-medium focus:outline-none"
                >
                  <option value="PASSPORT" className="bg-[#0F1624]">Passport</option>
                  <option value="NATIONAL_ID" className="bg-[#0F1624]">National ID / Aadhaar / SSN</option>
                  <option value="DRIVERS_LICENSE" className="bg-[#0F1624]">Driver&apos;s License</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Document ID Number (Masked at Storage)</label>
                <input
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  placeholder="Enter ID number (masked automatically)"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Residential Street Address</label>
                <input
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Street, Apartment / Building"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Postal / ZIP Code</label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Postal Code"
                  required
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="font-semibold text-slate-500 dark:text-slate-400">Verification Tier</label>
                <select
                  value={targetTier}
                  onChange={(e) => setTargetTier(e.target.value as 'Verified' | 'Verified Plus')}
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-semibold focus:outline-none"
                >
                  <option value="Verified" className="bg-[#0F1624]">Verified ($50K Daily Fiat / 1M USDT Withdrawal)</option>
                  <option value="Verified Plus" className="bg-[#0F1624]">Verified Plus ($2M Daily Fiat / 8M USDT Withdrawal)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingKyc}
              className="px-6 h-11 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-sm font-bold"
            >
              {submittingKyc ? 'Submitting KYC Verification...' : 'Submit KYC & Verify Account'}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3">
              <h2 className="text-sm font-bold">Account Limits</h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Fiat Deposit &amp; Withdrawal Limits</span>
                  <span className="font-mono font-semibold">{isPlus ? '$2,000,000 Daily' : '$50,000 Daily'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Crypto Deposit Limit</span>
                  <span className="font-mono font-semibold">Unlimited</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Crypto Withdrawal Limit</span>
                  <span className="font-mono font-semibold">{isPlus ? '8,000,000 USDT Daily' : '1,000,000 USDT Daily'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Margin Leverage Access</span>
                  <span className="font-mono font-semibold">Up to 5x Isolated / 3x Cross</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3">
              <h2 className="text-sm font-bold">Verified Identity Record</h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Legal Name</span>
                  <span className="font-semibold">{kycProfile?.fullName || userProfile?.displayName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Country / Nationality</span>
                  <span className="font-semibold">
                    {kycProfile?.country || userProfile?.country} · {kycProfile?.nationality || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">ID Document</span>
                  <span className="font-mono">
                    {kycProfile ? `${kycProfile.documentType} (${kycProfile.documentNumberMasked})` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Registered Email</span>
                  <span className="font-mono">{userProfile?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Verified On</span>
                  <span className="font-mono">{formatTimestamp(kycProfile?.submittedAt)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'security') {
    const twoFa = securitySettings?.twoFactorEnabled ?? false;
    const whitelist = securitySettings?.withdrawalWhitelistEnabled ?? false;
    const hasAntiPhish = Boolean(securitySettings?.antiPhishingCode);
    const alerts = securitySettings?.loginAlerts ?? true;
    const enabledCount = [twoFa, whitelist, hasAntiPhish, alerts].filter(Boolean).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Security Center</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {enabledCount}/4 active protections configured on your CryptoX account
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] divide-y divide-slate-100 dark:divide-[#1E293B]">
          {/* Authenticator App 2FA */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <Smartphone className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] mt-0.5" />
              <div>
                <div className="text-sm font-bold">Authenticator App (2FA)</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Require a 6-digit TOTP verification code for withdrawals and API key changes.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-semibold ${twoFa ? 'text-[#10B981]' : 'text-slate-500 dark:text-slate-400'}`}>
                {twoFa ? 'Enabled' : 'Not Configured'}
              </span>
              <button
                onClick={() => (twoFa ? void updateSecurity({ twoFactorEnabled: false }) : setShow2faModal(true))}
                className="px-4 py-1.5 rounded bg-slate-100 dark:bg-[#162032] hover:bg-[#22D3EE] hover:text-[#04131D] text-xs font-semibold transition-colors"
              >
                {twoFa ? 'Disable' : 'Enable 2FA'}
              </button>
            </div>
          </div>

          {/* Anti-Phishing Code */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 text-[#10B981] mt-0.5" />
              <div>
                <div className="text-sm font-bold">Anti-Phishing Code</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Attach a secret personal phrase to every official CryptoX notification.
                  {hasAntiPhish && (
                    <span className="ml-2 font-mono text-slate-900 dark:text-[#E2E8F0]">
                      Active: {securitySettings?.antiPhishingCode}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={antiPhishInput}
                onChange={(e) => setAntiPhishInput(e.target.value)}
                maxLength={24}
                placeholder="e.g. CX-SAFE-99"
                className="h-9 px-3 rounded bg-slate-100 dark:bg-[#162032] text-xs font-mono"
              />
              <button
                onClick={() => {
                  if (!antiPhishInput.trim()) return;
                  void updateSecurity({ antiPhishingCode: antiPhishInput.trim() });
                  setAntiPhishInput('');
                }}
                className="px-4 h-9 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
              >
                Save
              </button>
            </div>
          </div>

          {/* Withdrawal Whitelist */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <Lock className="w-5 h-5 text-slate-500 dark:text-slate-400 mt-0.5" />
              <div>
                <div className="text-sm font-bold">Withdrawal Address Whitelist</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Restrict outgoing withdrawals strictly to pre-approved wallet addresses.
                </div>
              </div>
            </div>
            <button
              onClick={() => void updateSecurity({ withdrawalWhitelistEnabled: !whitelist })}
              className={`px-4 py-1.5 rounded text-xs font-semibold ${
                whitelist
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-slate-100 dark:bg-[#162032] text-slate-500 dark:text-slate-400'
              }`}
            >
              {whitelist ? 'Whitelist On' : 'Turn On'}
            </button>
          </div>

          {/* Login Alerts */}
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] mt-0.5" />
              <div>
                <div className="text-sm font-bold">Real-Time Login &amp; Device Alerts</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verify Google OAuth sessions and monitor active browser logins.
                </div>
              </div>
            </div>
            <button
              onClick={() => void updateSecurity({ loginAlerts: !alerts })}
              className={`px-4 py-1.5 rounded text-xs font-semibold ${
                alerts
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-slate-100 dark:bg-[#162032] text-slate-500 dark:text-slate-400'
              }`}
            >
              {alerts ? 'Active' : 'Enable'}
            </button>
          </div>
        </div>

        {/* 2FA Setup Modal */}
        {show2faModal && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShow2faModal(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-4 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold">Enable Authenticator 2FA</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scan this QR code in Google Authenticator or Authy, then confirm activation.
              </p>
              <div className="inline-block p-3 rounded bg-white">
                <QRCodeSVG
                  value={`otpauth://totp/CryptoX:${userProfile?.email || 'trader'}?secret=CRYPTOX2FA7792KM&issuer=CryptoX`}
                  size={130}
                />
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">Secret: CRYPTOX2FA7792KM</div>
              <button
                onClick={async () => {
                  await updateSecurity({ twoFactorEnabled: true });
                  setShow2faModal(false);
                }}
                className="w-full h-10 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
              >
                Activate 2FA Protection
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'custody') {
    const connectAdminMetaMask = async () => {
      try {
        const { account } = await connectMetaMaskAccount();
        setEvmInput(account);
        pushToast({
          type: 'success',
          title: 'Wallet Address Loaded',
          message: `${account.slice(0, 6)}...${account.slice(-4)} prefilled for EVM custody.`,
        });
      } catch (err) {
        const parsed = extractWalletErrorMessage(err);
        pushToast({
          type: 'error',
          title: 'Wallet Connection Failed',
          message: parsed.message,
        });
      }
    };

    const sourceLabel =
      custodyConfig.source === 'env'
        ? 'Environment Secrets (EXCHANGE_EVM_WALLET / EXCHANGE_BTC_WALLET)'
        : custodyConfig.source === 'firestore'
          ? 'Admin Custody Config (Firestore)'
          : 'Not Configured';

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Exchange Custody Wallets</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Official CryptoX treasury/hot wallets receiving all verified on-chain user deposits directly.
            </p>
          </div>
          <button
            onClick={() => navigate('/assets/deposit')}
            className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
          >
            Go to Deposit Page →
          </button>
        </div>

        {/* Active Custody Summary */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[#1E293B] pb-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Landmark className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Active Official Custody Endpoints</span>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                custodyConfig.source === 'unconfigured'
                  ? 'bg-[#F43F5E]/15 text-[#F43F5E]'
                  : 'bg-[#10B981]/15 text-[#10B981]'
              }`}
            >
              Source: {sourceLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] space-y-2">
              <div className="font-semibold text-slate-500 dark:text-slate-400">EVM Custody Wallet (ETH · BSC · ARB)</div>
              {custodyConfig.evmAddress ? (
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs break-all text-slate-900 dark:text-[#E2E8F0]">
                    {custodyConfig.evmAddress}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(custodyConfig.evmAddress);
                      pushToast({ type: 'info', title: 'Copied EVM custody address' });
                    }}
                    className="p-1.5 rounded bg-slate-200 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="text-[#F43F5E] font-medium">Not set — EVM deposits are paused.</div>
              )}
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] space-y-2">
              <div className="font-semibold text-slate-500 dark:text-slate-400">Bitcoin Mainnet Custody Wallet (BTC)</div>
              {custodyConfig.btcAddress ? (
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs break-all text-slate-900 dark:text-[#E2E8F0]">
                    {custodyConfig.btcAddress}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(custodyConfig.btcAddress);
                      pushToast({ type: 'info', title: 'Copied BTC custody address' });
                    }}
                    className="p-1.5 rounded bg-slate-200 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="text-[#F43F5E] font-medium">Not set — BTC deposits are paused.</div>
              )}
            </div>
          </div>
        </div>

        {/* Admin Editable Configuration vs Non-Admin Read-Only Notice */}
        {isAdmin ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingCustody(true);
              await saveCustodyConfig(evmInput, btcInput);
              setSavingCustody(false);
            }}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#10B981]" />
                  Configure Exchange Owner Receiving Wallets
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Backend verifies <code className="font-mono">tx.to === EXCHANGE_WALLET</code> before crediting any user Spot balance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void connectAdminMetaMask()}
                className="px-3 py-1.5 rounded bg-slate-100 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] text-xs font-semibold"
              >
                Use Connected MetaMask Address
              </button>
            </div>

            {custodyConfig.source === 'env' && (
              <div className="p-3 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-xs text-slate-900 dark:text-[#E2E8F0]">
                Note: Environment variables (<code className="font-mono">EXCHANGE_EVM_WALLET</code> /{' '}
                <code className="font-mono">EXCHANGE_BTC_WALLET</code>) are currently active on the server and override
                Firestore values for configured chains.
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">
                  Official EVM Receiving Wallet (ETH, BSC BEP20, Arbitrum One · 0x...)
                </label>
                <input
                  value={evmInput}
                  onChange={(e) => setEvmInput(e.target.value)}
                  placeholder="0xYourExchangeColdOrHotWalletAddress"
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-500 dark:text-slate-400">
                  Official Bitcoin Receiving Wallet (BTC Mainnet · bc1q..., 1..., or 3...)
                </label>
                <input
                  value={btcInput}
                  onChange={(e) => setBtcInput(e.target.value)}
                  placeholder="bc1qYourExchangeBitcoinCustodyAddress"
                  className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingCustody}
              className="px-6 h-10 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-xs font-bold"
            >
              {savingCustody ? 'Saving Custody Wallets...' : 'Save Exchange Custody Wallets'}
            </button>
          </form>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 flex items-start gap-3 text-xs">
            <Lock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">Read-Only Custody Verification</div>
              <p className="text-slate-500 dark:text-slate-400">
                Only the authorized CryptoX exchange administrator can update official treasury receiving wallets. Always
                verify deposits are sent strictly to the addresses listed above.
              </p>
            </div>
          </div>
        )}

        {/* Admin 1-Click MetaMask Withdrawal Payout Queue */}
        {isAdmin && (() => {
          const pendingList = withdrawalRequests.filter((w) => w.status === 'PENDING');
          const historyList = withdrawalRequests.filter((w) => w.status !== 'PENDING');

          const handleOneClickMetaMaskPayout = async (req: WithdrawalRequest) => {
            const chainCfg = EVM_CHAIN_CONFIG[req.network];
            if (!chainCfg) {
              pushToast({
                type: 'error',
                title: 'Non-EVM Network',
                message: `MetaMask supports ETH/BSC/ARB. For ${req.network}, send externally and paste TxHash.`,
              });
              return;
            }

            setProcessingReqId(req.requestId);
            try {
              const { provider: eth, account: sender } = await connectMetaMaskAccount();

              try {
                await eth.request({
                  method: 'wallet_switchEthereumChain',
                  params: [{ chainId: chainCfg.chainIdHex }],
                });
              } catch (switchErr: unknown) {
                const code = (switchErr as { code?: number })?.code;
                if (code === 4902) {
                  await eth.request({
                    method: 'wallet_addEthereumChain',
                    params: [chainCfg],
                  });
                } else {
                  throw switchErr;
                }
              }

              let txParams: Record<string, string>;
              const isNative = req.asset === chainCfg.nativeCurrency.symbol;
              const amtStr = req.netAmount.toFixed(8).replace(/\.?0+$/, '');
              if (isNative) {
                const wei = decimalToBaseUnits(amtStr, 18);
                txParams = {
                  from: sender,
                  to: req.address,
                  value: `0x${wei.toString(16)}`,
                };
              } else {
                const tokenCfg = ERC20_CONTRACTS[req.network]?.[req.asset];
                if (!tokenCfg) {
                  throw new Error(
                    `Direct MetaMask ERC-20 config not mapped for ${req.asset} on ${req.network}. Send manually and paste TxHash.`
                  );
                }
                const units = decimalToBaseUnits(amtStr, tokenCfg.decimals);
                txParams = {
                  from: sender,
                  to: tokenCfg.address,
                  data: encodeErc20TransferData(req.address, units),
                };
              }

              const sentHash = (await eth.request({
                method: 'eth_sendTransaction',
                params: [txParams],
              })) as string;

              await completeWithdrawalRequest(req, sentHash, 'Paid via 1-Click MetaMask');
            } catch (err) {
              pushToast({
                type: 'error',
                title: 'MetaMask Payout Cancelled',
                message: err instanceof Error ? err.message : 'Unable to broadcast MetaMask payout.',
              });
            } finally {
              setProcessingReqId(null);
            }
          };

          return (
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-3">
                <div>
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                    Admin 1-Click MetaMask Payout Queue
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Review user withdrawal requests and click once to prefill recipient &amp; net amount in MetaMask — your private key stays safe inside MetaMask.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] text-xs font-bold font-mono">
                  {pendingList.length} Pending
                </span>
              </div>

              {pendingList.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No pending withdrawal requests right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingList.map((req) => {
                    const isEvm = Boolean(EVM_CHAIN_CONFIG[req.network]);
                    const supportsOneClick =
                      isEvm &&
                      (req.asset === EVM_CHAIN_CONFIG[req.network].nativeCurrency.symbol ||
                        Boolean(ERC20_CONTRACTS[req.network]?.[req.asset]));
                    const busy = processingReqId === req.requestId;

                    return (
                      <div
                        key={req.requestId}
                        className="p-4 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold font-mono">
                                {req.netAmount} {req.asset}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-[#162032] font-semibold">
                                {req.network}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">({req.userEmail})</span>
                            </div>
                            <div className="font-mono text-[11px] text-slate-900 dark:text-[#E2E8F0] break-all">
                              To: {req.address}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              Deducted: {req.amount} {req.asset} · Fee: {req.fee} {req.asset} ·{' '}
                              {formatTimestamp(req.createdAt)}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {supportsOneClick && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleOneClickMetaMaskPayout(req)}
                                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-50 text-[#04131D] text-xs font-bold"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                {busy ? 'Confirm in MetaMask...' : '1-Click Pay via MetaMask'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setProcessingReqId(req.requestId);
                                await rejectWithdrawalRequest(req, 'Rejected & refunded by exchange admin');
                                setProcessingReqId(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 h-9 rounded-md border border-[#F43F5E]/40 text-[#F43F5E] hover:bg-[#F43F5E]/10 disabled:opacity-50 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject &amp; Refund
                            </button>
                          </div>
                        </div>

                        {/* Manual / BTC TxHash completion */}
                        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200 dark:border-[#1E293B]">
                          <input
                            value={manualTxInputs[req.requestId] || ''}
                            onChange={(e) =>
                              setManualTxInputs((prev) => ({ ...prev, [req.requestId]: e.target.value }))
                            }
                            placeholder={
                              req.network === 'BTC'
                                ? 'Paste Bitcoin payout TxID after sending from MetaMask BTC'
                                : 'Or paste manual payout TxHash (0x...)'
                            }
                            className="flex-1 h-8 px-3 rounded bg-white dark:bg-[#162032] text-xs font-mono focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busy || (manualTxInputs[req.requestId] || '').trim().length < 10}
                            onClick={async () => {
                              const hash = (manualTxInputs[req.requestId] || '').trim();
                              if (hash.length < 10) return;
                              setProcessingReqId(req.requestId);
                              const ok = await completeWithdrawalRequest(req, hash, 'Settled manually by admin');
                              if (ok) {
                                setManualTxInputs((prev) => {
                                  const next = { ...prev };
                                  delete next[req.requestId];
                                  return next;
                                });
                              }
                              setProcessingReqId(null);
                            }}
                            className="px-4 h-8 rounded bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
                          >
                            Mark Paid
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {historyList.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-[#1E293B] space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recent Settled / Rejected Payouts</div>
                  <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/60">
                    {historyList.slice(0, 8).map((req) => (
                      <div key={req.requestId} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-mono font-bold">
                            {req.netAmount} {req.asset}
                          </span>{' '}
                          <span className="text-slate-500 dark:text-slate-400">
                            ({req.network}) → {req.address.slice(0, 8)}...{req.address.slice(-6)} · {req.userEmail}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {req.status === 'COMPLETED' && req.payoutTxHash && (
                            <a
                              href={getExplorerTxUrl(req.network, req.payoutTxHash)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8] hover:underline font-mono"
                            >
                              Tx <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <span
                            className={`font-semibold ${
                              req.status === 'COMPLETED' ? 'text-[#10B981]' : 'text-[#F43F5E]'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    );
  }

  // API Management View
  const togglePerm = (perm: string) => {
    setApiPerms((prev) =>
      prev.includes(perm) ? (prev.length > 1 ? prev.filter((p) => p !== perm) : prev) : [...prev, perm]
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">API Management</h1>

      {/* Create API Key Form */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!apiLabel.trim()) return;
          const sec = await createApiKey(apiLabel.trim(), apiPerms, apiIp.trim() || 'Unrestricted');
          if (sec) {
            setRevealedSecret(sec);
            setApiLabel('');
            setApiIp('');
          }
        }}
        className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-4"
      >
        <div className="text-sm font-bold flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
          Create Scoped API Key
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            value={apiLabel}
            onChange={(e) => setApiLabel(e.target.value)}
            placeholder="Key Label (e.g. Quant Bot 01)"
            required
            className="h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-xs focus:outline-none"
          />
          <input
            value={apiIp}
            onChange={(e) => setApiIp(e.target.value)}
            placeholder="Trusted IP Allowlist (optional, e.g. 203.0.113.4)"
            className="h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-xs font-mono focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {['READ_ONLY', 'SPOT_TRADE', 'MARGIN_TRADE', 'WITHDRAW'].map((p) => (
            <label key={p} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={apiPerms.includes(p)}
                onChange={() => togglePerm(p)}
                className="accent-[#22D3EE]"
              />
              <span>{p}</span>
            </label>
          ))}
        </div>
        <button
          type="submit"
          className="px-5 py-2 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
        >
          Generate API Key
        </button>

        {revealedSecret && (
          <div className="p-3 rounded bg-[#10B981]/10 border border-[#10B981]/30 text-xs space-y-1">
            <div className="font-bold text-[#10B981]">Secret Key (Copy now — shown once):</div>
            <code className="font-mono break-all select-all">{revealedSecret}</code>
          </div>
        )}
      </form>

      {/* Existing API Keys */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] divide-y divide-slate-100 dark:divide-[#1E293B]">
        {apiKeys.map((k) => (
          <div key={k.id || k.apiKey} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{k.label}</span>
                <span className={k.status === 'ACTIVE' ? 'text-[#10B981] font-semibold' : 'text-slate-500 dark:text-slate-400'}>
                  {k.status}
                </span>
              </div>
              <div className="font-mono text-slate-500 dark:text-slate-400">API Key: {k.apiKey}</div>
              <div className="text-slate-500 dark:text-slate-400">
                Permissions: {k.permissions.join(' · ')} · IP: {k.ipRestriction} · Created {formatTimestamp(k.createdAt)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {k.status === 'ACTIVE' && k.id && (
                <button
                  onClick={() => void revokeApiKey(k.id!)}
                  className="px-3 py-1.5 rounded bg-slate-100 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] font-semibold"
                >
                  Revoke
                </button>
              )}
              {k.id && (
                <button
                  onClick={() => void deleteApiKey(k.id!)}
                  className="p-1.5 rounded text-[#F43F5E] hover:bg-slate-100 dark:hover:bg-[#162032]"
                  title="Delete API Key"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {apiKeys.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">No API keys generated yet.</div>
        )}
      </div>
    </div>
  );
};
