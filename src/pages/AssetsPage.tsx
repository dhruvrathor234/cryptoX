import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from '../components/CoinIcon';
import {
  decimalToBaseUnits,
  DEPOSIT_ASSETS,
  encodeErc20TransferData,
  ERC20_CONTRACTS,
  EVM_CHAIN_CONFIG,
  formatAmount,
  formatPrice,
  formatTimestamp,
  formatUsd,
  getCustodyAddressForNetwork,
  getNetworksForAsset,
} from '../lib/formatters';
import {
  connectMetaMaskAccount,
  discoverMetaMaskProvider,
  extractWalletErrorMessage,
} from '../lib/web3';
import type { OnChainVerifyResult } from '../types/exchange';

export type AssetsSubView = 'overview' | 'spot' | 'margin' | 'funding' | 'deposit' | 'withdraw';

export const AssetsPage: React.FC<{ view: AssetsSubView }> = ({ view }) => {
  const {
    userProfile,
    isAdmin,
    custodyConfig,
    wallets,
    tickers,
    transfers,
    withdrawalRequests,
    totalEquityUsd,
    spotEquityUsd,
    marginEquityUsd,
    marginDebtUsd,
    marginLevel,
    fundingEquityUsd,
    securitySettings,
    transferFunds,
    verifyAndCreditDeposit,
    withdrawCrypto,
    marginBorrow,
    marginRepay,
    navigate,
    pushToast,
  } = useExchange();

  // Internal Transfer Modal
  const [transferOpen, setTransferOpen] = useState(false);
  const [trFrom, setTrFrom] = useState<'Spot' | 'Funding' | 'Cross Margin'>('Spot');
  const [trTo, setTrTo] = useState<'Spot' | 'Funding' | 'Cross Margin'>('Cross Margin');
  const [trAsset, setTrAsset] = useState('USDT');
  const [trAmount, setTrAmount] = useState('');

  // Margin Borrow/Repay Modal
  const [marginModal, setMarginModal] = useState<'borrow' | 'repay' | null>(null);
  const [marginAsset, setMarginAsset] = useState('USDT');
  const [marginAmt, setMarginAmt] = useState('');

  // Deposit State (Real On-Chain & Web3 Wallet)
  const [depAsset, setDepAsset] = useState('USDT');
  const [depNetwork, setDepNetwork] = useState(getNetworksForAsset('USDT')[0].id);
  const [txHashInput, setTxHashInput] = useState('');
  const [verifyingDep, setVerifyingDep] = useState(false);
  const [verifiedReceipt, setVerifiedReceipt] = useState<OnChainVerifyResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Web3 Wallet Connect (MetaMask / EIP-1193)
  const [web3Account, setWeb3Account] = useState<string | null>(null);
  const [web3SendAmount, setWeb3SendAmount] = useState('');
  const [web3Sending, setWeb3Sending] = useState(false);
  const [web3ChainId, setWeb3ChainId] = useState<string | null>(null);

  // Withdraw State
  const [wdAsset, setWdAsset] = useState('USDT');
  const [wdNetwork, setWdNetwork] = useState(getNetworksForAsset('USDT')[0].id);
  const [wdAddress, setWdAddress] = useState('');
  const [wdAmount, setWdAmount] = useState('');
  const [wd2fa, setWd2fa] = useState('');

  // Overview/Spot Zero-balance filter
  const [hideZeroBalances, setHideZeroBalances] = useState(false);

  const allSupportedAssets = useMemo(() => {
    const set = new Set<string>(['USDT', 'USDC', 'BTC', 'ETH', 'BNB', 'SOL']);
    for (const t of tickers) {
      set.add(t.baseAsset);
    }
    for (const w of wallets) {
      set.add(w.asset);
    }
    return Array.from(set);
  }, [tickers, wallets]);

  const getUsdPrice = (asset: string) => {
    if (asset === 'USDT' || asset === 'USDC' || asset === 'FDUSD') return 1;
    return tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT')?.price ?? 0;
  };

  // Merge live user wallets with all live market coins so zero-balance real accounts show live prices & Deposit CTAs
  const displayedAssetRows = useMemo(() => {
    const walletMap = new Map(wallets.map((w) => [w.asset, w]));
    return allSupportedAssets
      .map((asset) => {
        const w = walletMap.get(asset);
        const spotAvailable = w?.spotAvailable ?? 0;
        const spotLocked = w?.spotLocked ?? 0;
        const fundingAvailable = w?.fundingAvailable ?? 0;
        const marginCollateral = w?.marginCollateral ?? 0;
        const marginBorrowed = w?.marginBorrowed ?? 0;
        const net = spotAvailable + spotLocked + fundingAvailable + marginCollateral - marginBorrowed;
        const px = getUsdPrice(asset);
        const tickSize = tickers.find((t) => t.baseAsset === asset && t.quoteAsset === 'USDT')?.tickSize ?? 0.01;
        return {
          asset,
          spotAvailable,
          spotLocked,
          fundingAvailable,
          marginCollateral,
          marginBorrowed,
          net,
          px,
          tickSize,
          usdVal: net * px,
        };
      })
      .filter((row) => (hideZeroBalances ? Math.abs(row.net) > 1e-9 : true))
      .sort((a, b) => b.usdVal - a.usdVal);
  }, [allSupportedAssets, wallets, tickers, hideZeroBalances]);

  useEffect(() => {
    void discoverMetaMaskProvider().then((eth) => {
      if (!eth) return;
      eth
        .request({ method: 'eth_accounts' })
        .then((accs) => {
          if (Array.isArray(accs) && typeof accs[0] === 'string') {
            setWeb3Account(accs[0]);
          }
        })
        .catch(() => {});
    });
  }, []);

  const connectWeb3Wallet = async () => {
    try {
      const { account, chainIdHex } = await connectMetaMaskAccount();
      setWeb3Account(account);
      if (chainIdHex) setWeb3ChainId(chainIdHex);
      pushToast({
        type: 'success',
        title: 'Web3 Wallet Connected',
        message: `${account.slice(0, 6)}...${account.slice(-4)} linked for on-chain deposits.`,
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

  const handleWeb3Deposit = async (toAddr: string, networkId: string, asset: string) => {
    const eth = await discoverMetaMaskProvider();
    const activeAccount = web3Account;
    if (!eth || !activeAccount) {
      await connectWeb3Wallet();
      return;
    }
    if (!EVM_CHAIN_CONFIG[networkId]) {
      pushToast({
        type: 'error',
        title: 'EVM Network Required',
        message: 'Browser Web3 deposits support ETH, BSC, or ARB. For BTC, send from a Bitcoin wallet and paste TxID.',
      });
      return;
    }
    const amtNum = parseFloat(web3SendAmount);
    if (!amtNum || amtNum <= 0) {
      pushToast({ type: 'error', title: 'Invalid Amount', message: `Enter a valid ${asset} amount to send.` });
      return;
    }

    setWeb3Sending(true);
    try {
      const chainCfg = EVM_CHAIN_CONFIG[networkId];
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
      const isNative = asset === chainCfg.nativeCurrency.symbol;
      if (isNative) {
        const wei = decimalToBaseUnits(web3SendAmount, 18);
        txParams = {
          from: activeAccount,
          to: toAddr,
          value: `0x${wei.toString(16)}`,
        };
      } else {
        const tokenCfg = ERC20_CONTRACTS[networkId]?.[asset];
        if (!tokenCfg) {
          throw new Error(
            `Direct ERC-20 contract config not mapped for ${asset} on ${networkId}. Transfer ${asset} externally and verify TxHash below.`
          );
        }
        const units = decimalToBaseUnits(web3SendAmount, tokenCfg.decimals);
        txParams = {
          from: activeAccount,
          to: tokenCfg.address,
          data: encodeErc20TransferData(toAddr, units),
        };
      }

      const sentHash = (await eth.request({
        method: 'eth_sendTransaction',
        params: [txParams],
      })) as string;

      setTxHashInput(sentHash);
      pushToast({
        type: 'info',
        title: 'Transaction Broadcast',
        message: 'Waiting for blockchain confirmation before crediting your Spot wallet...',
      });

      // Poll once after short delay or let user re-verify
      setTimeout(async () => {
        setVerifyingDep(true);
        const verified = await verifyAndCreditDeposit({
          asset,
          network: networkId,
          txHash: sentHash,
        });
        if (verified) setVerifiedReceipt(verified);
        setVerifyingDep(false);
      }, 5000);
    } catch (err) {
      const parsed = extractWalletErrorMessage(err);
      pushToast({
        type: 'error',
        title: 'Web3 Transaction Failed',
        message: parsed.message,
      });
    } finally {
      setWeb3Sending(false);
    }
  };

  if (view === 'deposit') {
    const safeAsset = (DEPOSIT_ASSETS as readonly string[]).includes(depAsset) ? depAsset : 'USDT';
    const networks = getNetworksForAsset(safeAsset);
    const activeNet = networks.find((n) => n.id === depNetwork) || networks[0];
    const depAddr = getCustodyAddressForNetwork(activeNet.id, custodyConfig);
    const isEvmNetwork = Boolean(EVM_CHAIN_CONFIG[activeNet.id]);
    const isCustodyReady = Boolean(depAddr);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold">Deposit Crypto (Direct Exchange Custody)</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Send real crypto directly to the official CryptoX exchange custody wallet and verify confirmations on-chain.
            </p>
          </div>
          <button
            onClick={() => navigate('/assets/withdraw')}
            className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
          >
            Withdraw Crypto →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-6">
            {/* Step 1: Select Coin */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">1. Select Coin</span>
                <select
                  value={safeAsset}
                  onChange={(e) => {
                    const c = e.target.value;
                    setDepAsset(c);
                    setDepNetwork(getNetworksForAsset(c)[0].id);
                    setVerifiedReceipt(null);
                  }}
                  className="h-8 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs font-bold focus:outline-none"
                >
                  {DEPOSIT_ASSETS.map((c) => (
                    <option key={c} value={c} className="bg-[#0F1624]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {DEPOSIT_ASSETS.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setDepAsset(c);
                      setDepNetwork(getNetworksForAsset(c)[0].id);
                      setVerifiedReceipt(null);
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-bold transition-colors ${
                      safeAsset === c
                        ? 'border-[#38BDF8] bg-[#38BDF8]/10'
                        : 'border-slate-200 dark:border-[#1E293B] hover:border-slate-500'
                    }`}
                  >
                    <CoinIcon asset={c} size={16} />
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Select Network */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">2. Select Blockchain Network</div>
              <select
                value={activeNet.id}
                onChange={(e) => {
                  setDepNetwork(e.target.value);
                  setVerifiedReceipt(null);
                }}
                className="w-full h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-medium focus:outline-none"
              >
                {networks.map((n) => (
                  <option key={n.id} value={n.id} className="bg-[#0F1624]">
                    {n.name} ({n.eta})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 3: Official Exchange Custody Address & QR */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                3. Official CryptoX {activeNet.name} Exchange Custody Wallet
              </div>

              {isCustodyReady ? (
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B]">
                  <div className="p-2 rounded bg-white shrink-0">
                    <QRCodeSVG value={depAddr} size={104} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2 w-full">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Official Receiving Address ({activeNet.name})
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono break-all text-slate-900 dark:text-[#E2E8F0]">
                        {depAddr}
                      </code>
                      <button
                        onClick={() => {
                          void navigator.clipboard?.writeText(depAddr);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1800);
                        }}
                        className="p-1.5 rounded bg-slate-200 dark:bg-[#162032] hover:text-[#0284C7] dark:hover:text-[#38BDF8] shrink-0"
                        title="Copy Exchange Custody Address"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Minimum deposit: 0.0001 {safeAsset} · Strict Receiver Verification: {activeNet.eta}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg border border-[#38BDF8]/50 bg-[#38BDF8]/10 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#0284C7] dark:text-[#38BDF8]">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Official {activeNet.name} Custody Wallet Not Configured</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    Deposits on {activeNet.name} are paused until the exchange administrator sets an official{' '}
                    {activeNet.id === 'BTC' ? 'Bitcoin' : 'EVM (0x...)'} receiving custody wallet.
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => navigate('/account/custody')}
                      className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
                    >
                      Configure Exchange Custody Wallet →
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Step 4A: Direct Web3 MetaMask Deposit */}
            {isEvmNetwork && isCustodyReady && (
              <div className="pt-2 border-t border-slate-100 dark:border-[#1E293B] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    Send {safeAsset} Directly to Exchange Wallet ({activeNet.id})
                  </span>
                  {web3Account ? (
                    <span className="text-[11px] font-mono text-[#10B981]">
                      Connected: {web3Account.slice(0, 6)}...{web3Account.slice(-4)}
                      {web3ChainId ? ` · Chain ${parseInt(web3ChainId, 16)}` : ''}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void connectWeb3Wallet()}
                      className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                    >
                      Connect MetaMask / Web3
                    </button>
                  )}
                </div>

                {web3Account ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      value={web3SendAmount}
                      onChange={(e) => setWeb3SendAmount(e.target.value)}
                      placeholder={`Send real ${safeAsset} amount`}
                      className="flex-1 h-10 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={web3Sending}
                      onClick={() => void handleWeb3Deposit(depAddr, activeNet.id, safeAsset)}
                      className="px-4 h-10 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-xs font-bold whitespace-nowrap"
                    >
                      {web3Sending ? 'Signing...' : `Send ${safeAsset} to Exchange Wallet`}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void connectWeb3Wallet()}
                    className="w-full h-10 rounded-md border border-slate-300 dark:border-[#1E293B] hover:border-[#38BDF8] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    Connect Web3 Wallet (MetaMask / Rabby / Coinbase)
                  </button>
                )}
              </div>
            )}

            {/* Step 4B: Real On-Chain TxHash Verifier */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!txHashInput.trim() || !isCustodyReady) return;
                setVerifyingDep(true);
                setVerifiedReceipt(null);
                const res = await verifyAndCreditDeposit({
                  asset: safeAsset,
                  network: activeNet.id,
                  txHash: txHashInput.trim(),
                });
                if (res) {
                  setVerifiedReceipt(res);
                  setTxHashInput('');
                }
                setVerifyingDep(false);
              }}
              className="pt-3 border-t border-slate-100 dark:border-[#1E293B] space-y-2.5"
            >
              <div className="text-xs font-semibold">
                4. Verify Real On-Chain Transaction Hash ({activeNet.id} Mainnet RPC)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sent {safeAsset} to the official {activeNet.name} custody wallet? Paste the confirmed mainnet transaction
                hash below to verify receiver ownership and credit your Spot Wallet.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={txHashInput}
                  onChange={(e) => setTxHashInput(e.target.value)}
                  disabled={!isCustodyReady}
                  placeholder={activeNet.id === 'BTC' ? '64-hex Bitcoin TxID' : '0x... 64-hex EVM Transaction Hash'}
                  required
                  className="flex-1 h-10 px-3 rounded-md bg-slate-100 dark:bg-[#162032] disabled:opacity-50 text-xs font-mono focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verifyingDep || !isCustodyReady}
                  className="px-5 h-10 rounded-md bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
                >
                  {verifyingDep ? 'Verifying on Chain...' : 'Verify On-Chain & Credit'}
                </button>
              </div>
            </form>

            {verifiedReceipt && (
              <div className="p-4 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-[#10B981]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    On-Chain Transfer Verified &amp; Credited
                  </span>
                  <a
                    href={verifiedReceipt.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Explorer <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="font-mono text-[11px] text-slate-900 dark:text-[#E2E8F0]">
                  Credited: +{verifiedReceipt.amount} {verifiedReceipt.asset} · Block #{verifiedReceipt.blockNumber} ·{' '}
                  {verifiedReceipt.confirmations} confirmations
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Recent On-Chain Deposits */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3">
              <h3 className="text-sm font-bold">Recent Verified Deposits</h3>
              <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/50">
                {transfers
                  .filter((t) => t.type === 'DEPOSIT')
                  .slice(0, 8)
                  .map((t, i) => (
                    <div key={t.id || i} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <div className="min-w-0">
                        <div className="font-bold font-mono">
                          +{t.amount} {t.asset}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {t.network} · {t.txHash.slice(0, 14)}... · {formatTimestamp(t.createdAt)}
                        </div>
                      </div>
                      <span className="text-[#10B981] font-semibold shrink-0">{t.status}</span>
                    </div>
                  ))}
                {transfers.filter((t) => t.type === 'DEPOSIT').length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                    No deposits verified yet. Send real crypto or paste a mainnet TxHash to fund your Spot wallet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'withdraw') {
    const networks = getNetworksForAsset(wdAsset);
    const activeNet = networks.find((n) => n.id === wdNetwork) || networks[0];
    const avbl = wallets.find((w) => w.asset === wdAsset)?.spotAvailable ?? 0;
    const amtNum = parseFloat(wdAmount) || 0;
    const netReceive = Math.max(0, amtNum - activeNet.fee);
    const isUnverified = userProfile?.kycStatus === 'Unverified';
    const pendingAdminCount = isAdmin
      ? withdrawalRequests.filter((w) => w.status === 'PENDING').length
      : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold">Withdraw Crypto</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Submitted withdrawals are queued for 1-click MetaMask payout settlement by the exchange custody desk.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && pendingAdminCount > 0 && (
              <button
                onClick={() => navigate('/account/custody')}
                className="px-3 py-1.5 rounded bg-[#22D3EE] text-[#04131D] text-xs font-bold"
              >
                Process {pendingAdminCount} Pending Payout{pendingAdminCount > 1 ? 's' : ''} →
              </button>
            )}
            <button
              onClick={() => navigate('/assets/deposit')}
              className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
            >
              Deposit Crypto →
            </button>
          </div>
        </div>

        {isUnverified && (
          <div className="rounded-xl border border-[#38BDF8]/50 bg-[#38BDF8]/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <ShieldAlert className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
              <div>
                <div className="font-bold">Identity Verification (KYC) Required for Withdrawals</div>
                <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                  Complete your government ID &amp; address verification to unlock live crypto withdrawals.
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/account/identification')}
              className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
            >
              Verify Identity (KYC) →
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!wdAddress.trim() || amtNum <= activeNet.fee) return;
              const ok = await withdrawCrypto({
                asset: wdAsset,
                amount: amtNum,
                network: activeNet.id,
                address: wdAddress.trim(),
                fee: activeNet.fee,
                twoFaCode: wd2fa.trim(),
              });
              if (ok) {
                setWdAmount('');
                setWdAddress('');
                setWd2fa('');
              }
            }}
            className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-5"
          >
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Coin</label>
              <select
                value={wdAsset}
                onChange={(e) => {
                  setWdAsset(e.target.value);
                  setWdNetwork(getNetworksForAsset(e.target.value)[0].id);
                }}
                className="w-full h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-bold"
              >
                {allSupportedAssets.map((c) => (
                  <option key={c} value={c} className="bg-[#0F1624]">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recipient Address</label>
              <input
                value={wdAddress}
                onChange={(e) => setWdAddress(e.target.value)}
                placeholder={activeNet.id === 'BTC' ? 'bc1q... / 1... / 3... Bitcoin address' : '0x... EVM wallet address'}
                required
                className="w-full h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-mono focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Network</label>
              <select
                value={activeNet.id}
                onChange={(e) => setWdNetwork(e.target.value)}
                className="w-full h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-medium"
              >
                {networks.map((n) => (
                  <option key={n.id} value={n.id} className="bg-[#0F1624]">
                    {n.name} · Fee {n.fee} {wdAsset}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Amount</span>
                <span className="font-mono">
                  Spot Avbl: {formatAmount(avbl, 6)} {wdAsset}
                </span>
              </div>
              <div className="flex items-center h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032]">
                <input
                  type="number"
                  step="any"
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full bg-transparent text-sm font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setWdAmount(String(avbl))}
                  className="text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]"
                >
                  MAX
                </button>
              </div>
            </div>

            {securitySettings?.twoFactorEnabled && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">2FA Authenticator Code Required</label>
                <input
                  value={wd2fa}
                  onChange={(e) => setWd2fa(e.target.value)}
                  maxLength={6}
                  placeholder="6-digit code"
                  required
                  className="w-full h-11 px-3 rounded-md bg-slate-100 dark:bg-[#162032] text-sm font-mono tracking-widest"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#1E293B] text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400">Receive Amount (Fee: {activeNet.fee} {wdAsset})</span>
              <span className="text-base font-bold">
                {netReceive.toFixed(6)} {wdAsset}
              </span>
            </div>

            <button
              type="submit"
              disabled={isUnverified}
              className="w-full h-11 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-50 text-[#04131D] text-sm font-bold"
            >
              {isUnverified ? 'Complete KYC to Withdraw' : 'Confirm Withdrawal'}
            </button>
          </form>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold">Recent Withdrawals</h3>
            <div className="divide-y divide-slate-100 dark:divide-[#1E293B]/50">
              {transfers
                .filter((t) => t.type === 'WITHDRAW')
                .slice(0, 6)
                .map((t, i) => {
                  const hasRealTx = t.status === 'COMPLETED' && !t.txHash.startsWith('wd_');
                  const explorerBase = getNetworksForAsset(t.asset).find((n) => n.id === t.network)?.explorerUrl;
                  return (
                    <div key={t.id || i} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <div className="min-w-0">
                        <div className="font-bold font-mono">
                          -{t.amount} {t.asset}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {t.network} · To {t.address.slice(0, 8)}...{t.address.slice(-4)} · {formatTimestamp(t.createdAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {hasRealTx && explorerBase && (
                          <a
                            href={`${explorerBase}/tx/${t.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8] hover:underline font-mono"
                          >
                            Tx <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <span
                          className={`font-semibold ${
                            t.status === 'COMPLETED'
                              ? 'text-[#10B981]'
                              : t.status === 'PENDING'
                                ? 'text-[#0284C7] dark:text-[#38BDF8]'
                                : 'text-[#F43F5E]'
                          }`}
                        >
                          {t.status === 'PENDING' ? 'Awaiting Payout' : t.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              {transfers.filter((t) => t.type === 'WITHDRAW').length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">No withdrawals yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {view === 'overview'
              ? 'Estimated Total Value'
              : view === 'spot'
                ? 'Spot Wallet Balance'
                : view === 'margin'
                  ? 'Cross Margin Net Equity'
                  : 'Funding Wallet Balance'}
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums">
            {formatUsd(
              view === 'overview'
                ? totalEquityUsd
                : view === 'spot'
                  ? spotEquityUsd
                  : view === 'margin'
                    ? Math.max(0, marginEquityUsd - marginDebtUsd)
                    : fundingEquityUsd
            )}
          </div>
          {view === 'margin' && (
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center gap-3 pt-1">
              <span>Collateral: {formatUsd(marginEquityUsd)}</span>
              <span>·</span>
              <span className="text-[#F43F5E]">Debt: {formatUsd(marginDebtUsd)}</span>
              <span>·</span>
              <span className={marginLevel >= 2 ? 'text-[#10B981]' : 'text-[#0284C7] dark:text-[#38BDF8]'}>
                Margin Level: {marginDebtUsd > 0 ? marginLevel.toFixed(2) : '999.00'}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/assets/deposit')}
            className="px-4 py-2 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
          >
            Deposit
          </button>
          <button
            onClick={() => navigate('/assets/withdraw')}
            className="px-4 py-2 rounded-md bg-slate-100 dark:bg-[#162032] text-xs font-semibold"
          >
            Withdraw
          </button>
          <button
            onClick={() => setTransferOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-100 dark:bg-[#162032] text-xs font-semibold"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Transfer
          </button>
          {view === 'margin' && (
            <>
              <button
                onClick={() => setMarginModal('borrow')}
                className="px-4 py-2 rounded-md bg-[#10B981] text-white text-xs font-bold"
              >
                Borrow
              </button>
              <button
                onClick={() => setMarginModal('repay')}
                className="px-4 py-2 rounded-md bg-[#F43F5E] text-white text-xs font-bold"
              >
                Repay
              </button>
            </>
          )}
        </div>
      </div>

      {/* Wallet Distribution Strip on Overview */}
      {view === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/assets/spot')}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 text-left hover:border-[#38BDF8] transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Spot Account</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-1">{formatUsd(spotEquityUsd)}</div>
          </button>
          <button
            onClick={() => navigate('/assets/margin')}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 text-left hover:border-[#38BDF8] transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Cross Margin Account</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-1">
              {formatUsd(Math.max(0, marginEquityUsd - marginDebtUsd))}
            </div>
          </button>
          <button
            onClick={() => navigate('/assets/funding')}
            className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-4 text-left hover:border-[#38BDF8] transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Funding Account</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-1">{formatUsd(fundingEquityUsd)}</div>
          </button>
        </div>
      )}

      {/* Assets Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] overflow-x-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#1E293B]">
          <span className="text-xs font-bold">Supported Crypto Assets ({displayedAssetRows.length})</span>
          <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={hideZeroBalances}
              onChange={(e) => setHideZeroBalances(e.target.checked)}
              className="accent-[#22D3EE]"
            />
            Hide 0 balances
          </label>
        </div>
        <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 dark:border-[#1E293B] text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-medium">Asset</th>
              <th className="py-3 px-4 font-medium text-right">Live Price</th>
              <th className="py-3 px-4 font-medium text-right">Spot Available</th>
              <th className="py-3 px-4 font-medium text-right">In Order</th>
              <th className="py-3 px-4 font-medium text-right">Funding</th>
              <th className="py-3 px-4 font-medium text-right">Margin Collateral</th>
              <th className="py-3 px-4 font-medium text-right">Margin Debt</th>
              <th className="py-3 px-4 font-medium text-right">Total Value</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]/50 font-mono tabular-nums">
            {displayedAssetRows.map((w) => (
              <tr key={w.asset} className="hover:bg-slate-50 dark:hover:bg-[#162032]/40">
                <td className="py-3 px-4 font-sans font-bold">
                  <div className="flex items-center gap-2.5">
                    <CoinIcon asset={w.asset} size={22} />
                    {w.asset}
                  </div>
                </td>
                <td className="py-3 px-4 text-right">${formatPrice(w.px, w.tickSize)}</td>
                <td className="py-3 px-4 text-right">{formatAmount(w.spotAvailable, 6)}</td>
                <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">{formatAmount(w.spotLocked, 6)}</td>
                <td className="py-3 px-4 text-right">{formatAmount(w.fundingAvailable, 6)}</td>
                <td className="py-3 px-4 text-right">{formatAmount(w.marginCollateral, 6)}</td>
                <td className="py-3 px-4 text-right text-[#F43F5E]">{formatAmount(w.marginBorrowed, 6)}</td>
                <td className="py-3 px-4 text-right font-semibold">{formatUsd(w.usdVal)}</td>
                <td className="py-3 px-4 text-right font-sans whitespace-nowrap">
                  <div className="inline-flex items-center gap-3">
                    <button
                      onClick={() => {
                        const targetDep = (DEPOSIT_ASSETS as readonly string[]).includes(w.asset) ? w.asset : 'USDT';
                        setDepAsset(targetDep);
                        setDepNetwork(getNetworksForAsset(targetDep)[0].id);
                        navigate('/assets/deposit');
                      }}
                      className="text-[#10B981] hover:underline font-semibold"
                    >
                      Deposit
                    </button>
                    <button
                      onClick={() =>
                        navigate('/trade', {
                          pair: w.asset === 'USDT' || w.asset === 'USDC' ? 'BTC/USDT' : `${w.asset}/USDT`,
                          mode: view === 'margin' ? 'cross' : 'spot',
                        })
                      }
                      className="text-[#0284C7] dark:text-[#38BDF8] hover:underline font-semibold"
                    >
                      Trade
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {displayedAssetRows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-10 text-center font-sans text-xs text-slate-500 dark:text-slate-400">
                  No non-zero asset balances yet. Deposit crypto on-chain to fund your wallet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Internal Transfer Modal */}
      {transferOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setTransferOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Internal Wallet Transfer</h3>
              <button onClick={() => setTransferOpen(false)} className="text-xs text-slate-500 dark:text-slate-400">
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">From</label>
                <select
                  value={trFrom}
                  onChange={(e) => setTrFrom(e.target.value as 'Spot' | 'Funding' | 'Cross Margin')}
                  className="w-full h-10 mt-1 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs font-semibold"
                >
                  <option value="Spot">Spot</option>
                  <option value="Funding">Funding</option>
                  <option value="Cross Margin">Cross Margin</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">To</label>
                <select
                  value={trTo}
                  onChange={(e) => setTrTo(e.target.value as 'Spot' | 'Funding' | 'Cross Margin')}
                  className="w-full h-10 mt-1 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs font-semibold"
                >
                  <option value="Cross Margin">Cross Margin</option>
                  <option value="Spot">Spot</option>
                  <option value="Funding">Funding</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Coin</label>
              <select
                value={trAsset}
                onChange={(e) => setTrAsset(e.target.value)}
                className="w-full h-10 mt-1 px-2.5 rounded bg-slate-100 dark:bg-[#162032] text-xs font-semibold"
              >
                {allSupportedAssets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400">Amount</label>
              <input
                type="number"
                step="any"
                value={trAmount}
                onChange={(e) => setTrAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 mt-1 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono"
              />
            </div>
            <button
              onClick={async () => {
                const amt = parseFloat(trAmount);
                if (!amt || amt <= 0) return;
                const ok = await transferFunds({
                  asset: trAsset,
                  amount: amt,
                  fromAccount: trFrom,
                  toAccount: trTo,
                });
                if (ok) {
                  setTrAmount('');
                  setTransferOpen(false);
                }
              }}
              className="w-full h-10 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
            >
              Confirm Transfer
            </button>
          </div>
        </div>
      )}

      {/* Margin Borrow/Repay Modal */}
      {marginModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setMarginModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {marginModal === 'borrow' ? 'Borrow Cross Margin' : 'Repay Cross Margin'}
              </h3>
              <button onClick={() => setMarginModal(null)} className="text-xs text-slate-500 dark:text-slate-400">
                Close
              </button>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Keep Margin Level above 1.30 to avoid liquidation.</span>
            </div>
            <select
              value={marginAsset}
              onChange={(e) => setMarginAsset(e.target.value)}
              className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm"
            >
              <option value="USDT">USDT</option>
              <option value="BTC">BTC</option>
              <option value="ETH">ETH</option>
              <option value="SOL">SOL</option>
            </select>
            <input
              type="number"
              step="any"
              value={marginAmt}
              onChange={(e) => setMarginAmt(e.target.value)}
              placeholder="Amount"
              className="w-full h-10 px-3 rounded bg-slate-100 dark:bg-[#162032] text-sm font-mono"
            />
            <button
              onClick={async () => {
                const amt = parseFloat(marginAmt);
                if (!amt || amt <= 0) return;
                if (marginModal === 'borrow') await marginBorrow(marginAsset, amt);
                else await marginRepay(marginAsset, amt);
                setMarginAmt('');
                setMarginModal(null);
              }}
              className="w-full h-10 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
            >
              Confirm {marginModal === 'borrow' ? 'Borrow' : 'Repay'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
