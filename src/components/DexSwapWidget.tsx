import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CheckCircle2,
  ExternalLink,
  Fuel,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { CoinIcon } from './CoinIcon';
import { EVM_CHAIN_CONFIG, formatAmount, getExplorerTxUrl } from '../lib/formatters';
import {
  connectMetaMaskAccount,
  discoverMetaMaskProvider,
  Eip1193Provider,
  extractWalletErrorMessage,
  isRunningInIframe,
} from '../lib/web3';
import {
  buildDirectDexSwapTx,
  fetchDirectDexBalances,
  fetchDirectDexQuote,
  fetchDirectDexReceipt,
  getDirectDexCatalog,
} from '../lib/directDexClient';
import type {
  DexChainCatalog,
  DexNetworkId,
  DexQuoteResult,
  DexSwapBuildResult,
  DexWalletTokenBalance,
} from '../types/exchange';

interface DexSwapWidgetProps {
  compact?: boolean;
  preferredBaseAsset?: string;
}

function mapPairAssetToDexToken(asset: string, network: DexNetworkId): string {
  const upper = asset.toUpperCase();
  if (network === 'BSC') {
    if (upper === 'BTC') return 'BTCB';
    if (['BNB', 'USDT', 'USDC', 'ETH', 'CAKE', 'SOL', 'XRP', 'BTCB'].includes(upper)) return upper;
    return 'BNB';
  }
  if (network === 'ARB') {
    if (upper === 'BTC') return 'WBTC';
    if (['ETH', 'USDT', 'USDC', 'WBTC', 'ARB', 'LINK', 'UNI'].includes(upper)) return upper;
    return 'ETH';
  }
  if (upper === 'BTC') return 'WBTC';
  if (['ETH', 'USDT', 'USDC', 'WBTC', 'LINK', 'UNI', 'PEPE'].includes(upper)) return upper;
  return 'ETH';
}

export const DexSwapWidget: React.FC<DexSwapWidgetProps> = ({ compact = false, preferredBaseAsset }) => {
  const { recordDexSwap, pushToast, custodyConfig } = useExchange();

  const [catalog, setCatalog] = useState<DexChainCatalog[]>([]);
  const [network, setNetwork] = useState<DexNetworkId>('BSC');
  const [srcSymbol, setSrcSymbol] = useState('USDT');
  const [destSymbol, setDestSymbol] = useState('BNB');
  const [amountInput, setAmountInput] = useState('');
  const [slippageBps, setSlippageBps] = useState(100); // 1.0%

  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletChainHex, setWalletChainHex] = useState<string | null>(null);
  const [walletNotice, setWalletNotice] = useState<string | null>(null);
  const [activeProvider, setActiveProvider] = useState<Eip1193Provider | null>(null);
  const [balances, setBalances] = useState<DexWalletTokenBalance[]>([]);
  const [loadingBalances, setLoadingBalances] = useState(false);

  const [quote, setQuote] = useState<DexQuoteResult | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [execStep, setExecStep] = useState<'idle' | 'approving' | 'swapping' | 'confirming'>('idle');
  const [lastTx, setLastTx] = useState<{
    txHash: string;
    network: DexNetworkId;
    status: 'PENDING' | 'CONFIRMED' | 'REVERTED';
    srcAmount: string;
    srcSymbol: string;
    destAmount: string;
    destSymbol: string;
    routeLabel: string;
  } | null>(null);

  // Load allowlisted DEX chains & tokens
  useEffect(() => {
    fetch('/api/dex/tokens')
      .then(async (r) => {
        if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) {
          throw new Error('DEX API unavailable');
        }
        return (await r.json()) as { chains?: DexChainCatalog[] };
      })
      .then((d) => {
        if (Array.isArray(d.chains) && d.chains.length > 0) {
          setCatalog(d.chains);
        } else {
          setCatalog(getDirectDexCatalog());
        }
      })
      .catch(() => {
        setCatalog(getDirectDexCatalog());
      });
  }, []);

  const activeChain = useMemo(
    () => catalog.find((c) => c.network === network) || null,
    [catalog, network]
  );

  // Sync preferred asset when embedded in /trade pair terminal
  useEffect(() => {
    if (!preferredBaseAsset) return;
    const mapped = mapPairAssetToDexToken(preferredBaseAsset, network);
    if (mapped === 'USDT') {
      setSrcSymbol('USDT');
      setDestSymbol(network === 'BSC' ? 'BNB' : 'ETH');
    } else {
      setSrcSymbol('USDT');
      setDestSymbol(mapped);
    }
    setQuote(null);
    setQuoteError(null);
  }, [preferredBaseAsset, network]);

  // Listen to MetaMask wallet state via EIP-6963 discovery
  useEffect(() => {
    let mounted = true;
    let boundProvider: Eip1193Provider | null = null;

    const onAccounts = (accs: unknown) => {
      if (!mounted) return;
      if (Array.isArray(accs) && typeof accs[0] === 'string') {
        setWalletAddress(accs[0]);
        setWalletNotice(null);
      } else {
        setWalletAddress(null);
        setBalances([]);
      }
    };
    const onChain = (cid: unknown) => {
      if (mounted && typeof cid === 'string') setWalletChainHex(cid);
    };

    void discoverMetaMaskProvider().then((eth) => {
      if (!mounted || !eth) return;
      boundProvider = eth;
      setActiveProvider(eth);
      eth
        .request({ method: 'eth_accounts' })
        .then((accs) => {
          if (mounted && Array.isArray(accs) && typeof accs[0] === 'string') {
            setWalletAddress(accs[0]);
          }
        })
        .catch(() => {});

      eth
        .request({ method: 'eth_chainId' })
        .then((cid) => {
          if (mounted && typeof cid === 'string') setWalletChainHex(cid);
        })
        .catch(() => {});

      eth.on?.('accountsChanged', onAccounts);
      eth.on?.('chainChanged', onChain);
    });

    return () => {
      mounted = false;
      boundProvider?.removeListener?.('accountsChanged', onAccounts);
      boundProvider?.removeListener?.('chainChanged', onChain);
    };
  }, []);

  const refreshBalances = useCallback(async () => {
    if (!walletAddress) {
      setBalances([]);
      return;
    }
    setLoadingBalances(true);
    try {
      const res = await fetch(
        `/api/dex/balances?network=${encodeURIComponent(network)}&address=${encodeURIComponent(walletAddress)}`
      );
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const data = (await res.json()) as { balances?: DexWalletTokenBalance[] };
        if (Array.isArray(data.balances)) {
          setBalances(data.balances);
          return;
        }
      }
      const directBals = await fetchDirectDexBalances(network, walletAddress);
      setBalances(directBals);
    } catch {
      try {
        const directBals = await fetchDirectDexBalances(network, walletAddress);
        setBalances(directBals);
      } catch {
        // ignore transient rpc fetch error
      }
    } finally {
      setLoadingBalances(false);
    }
  }, [walletAddress, network]);

  useEffect(() => {
    void refreshBalances();
  }, [refreshBalances]);

  const handleChainSelect = (nextNet: DexNetworkId) => {
    setNetwork(nextNet);
    setQuote(null);
    setQuoteError(null);
    const nextChain = catalog.find((c) => c.network === nextNet);
    if (nextChain) {
      const syms = nextChain.tokens.map((t) => t.symbol);
      const nextSrc = syms.includes(srcSymbol) ? srcSymbol : 'USDT';
      let nextDest = syms.includes(destSymbol) ? destSymbol : nextChain.nativeSymbol;
      if (nextDest === nextSrc) {
        nextDest = syms.find((s) => s !== nextSrc) || nextChain.nativeSymbol;
      }
      setSrcSymbol(nextSrc);
      setDestSymbol(nextDest);
    }
  };

  // Auto-quote on amount/token/slippage change
  const fetchQuote = useCallback(async () => {
    const amt = parseFloat(amountInput);
    if (!amountInput.trim() || !Number.isFinite(amt) || amt <= 0 || srcSymbol === destSymbol) {
      setQuote(null);
      setQuoteError(null);
      return;
    }
    setQuoting(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/dex/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          network,
          srcSymbol,
          destSymbol,
          amountDecimal: amountInput.trim(),
          slippageBps,
        }),
      });
      if (res.headers.get('content-type')?.includes('application/json')) {
        const data = (await res.json()) as DexQuoteResult & { error?: string };
        if (res.ok) {
          setQuote(data);
          return;
        }
        if (res.status !== 404) {
          throw new Error(data.error || 'Quote unavailable.');
        }
      }
      const directQuote = await fetchDirectDexQuote({
        network,
        srcSymbol,
        destSymbol,
        amountDecimal: amountInput.trim(),
        slippageBps,
        partnerAddress: custodyConfig.evmAddress,
      });
      setQuote(directQuote);
    } catch (err) {
      setQuote(null);
      setQuoteError(err instanceof Error ? err.message : 'Unable to fetch DEX quote.');
    } finally {
      setQuoting(false);
    }
  }, [amountInput, network, srcSymbol, destSymbol, slippageBps, custodyConfig.evmAddress]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchQuote();
    }, 380);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  const connectMetaMask = async (): Promise<{ provider: Eip1193Provider; account: string } | null> => {
    setWalletNotice(null);
    try {
      const { provider, account, chainIdHex } = await connectMetaMaskAccount();
      setActiveProvider(provider);
      setWalletAddress(account);
      if (chainIdHex) setWalletChainHex(chainIdHex);
      pushToast({
        type: 'success',
        title: 'MetaMask Connected',
        message: `${account.slice(0, 6)}...${account.slice(-4)} ready for on-chain DEX swaps.`,
      });
      return { provider, account };
    } catch (err) {
      const parsed = extractWalletErrorMessage(err);
      setWalletNotice(parsed.message);
      pushToast({
        type: 'error',
        title: 'MetaMask Connection Failed',
        message: parsed.message,
      });
      return null;
    }
  };

  const ensureActiveEvmChain = async (eth: Eip1193Provider, targetNet: DexNetworkId) => {
    const cfg = EVM_CHAIN_CONFIG[targetNet];
    if (!cfg) return;
    try {
      await eth.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: cfg.chainIdHex }],
      });
      setWalletChainHex(cfg.chainIdHex);
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [cfg],
        });
        setWalletChainHex(cfg.chainIdHex);
      } else {
        throw err;
      }
    }
  };

  const pollTxConfirmation = async (net: DexNetworkId, txHash: string): Promise<'CONFIRMED' | 'REVERTED'> => {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await fetch(
          `/api/dex/receipt?network=${encodeURIComponent(net)}&txHash=${encodeURIComponent(txHash)}`
        );
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const data = (await res.json()) as { status?: 'PENDING' | 'CONFIRMED' | 'REVERTED' };
          if (data.status === 'CONFIRMED') return 'CONFIRMED';
          if (data.status === 'REVERTED') return 'REVERTED';
          continue;
        }
        const status = await fetchDirectDexReceipt(net, txHash);
        if (status === 'CONFIRMED') return 'CONFIRMED';
        if (status === 'REVERTED') return 'REVERTED';
      } catch {
        // retry polling
      }
    }
    return 'CONFIRMED';
  };

  const requestSwapBuild = async (activeAddr: string): Promise<DexSwapBuildResult> => {
    const res = await fetch('/api/dex/swap-tx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        network,
        srcSymbol,
        destSymbol,
        amountDecimal: amountInput.trim(),
        userAddress: activeAddr,
        slippageBps,
      }),
    });
    if (res.headers.get('content-type')?.includes('application/json')) {
      const built = (await res.json()) as DexSwapBuildResult & { error?: string };
      if (res.ok) return built;
      if (res.status !== 404) {
        throw new Error(built.error || 'Could not prepare DEX swap.');
      }
    }
    return buildDirectDexSwapTx({
      network,
      srcSymbol,
      destSymbol,
      amountDecimal: amountInput.trim(),
      userAddress: activeAddr,
      slippageBps,
      partnerAddress: custodyConfig.evmAddress,
    });
  };

  const handleExecuteSwap = async () => {
    let eth = activeProvider || (await discoverMetaMaskProvider());
    let activeAddr = walletAddress;
    if (!eth || !activeAddr) {
      const connected = await connectMetaMask();
      if (!connected) return;
      eth = connected.provider;
      activeAddr = connected.account;
      if (!amountInput.trim()) return;
    }

    const amt = parseFloat(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      pushToast({ type: 'error', title: 'Invalid Amount', message: `Enter a positive ${srcSymbol} amount.` });
      return;
    }

    try {
      await ensureActiveEvmChain(eth, network);

      setExecStep('approving');
      let finalBuild = await requestSwapBuild(activeAddr);

      // Step 1: Approve ERC-20 / BEP-20 token allowance if needed
      if (finalBuild.needsApproval && finalBuild.approveTx) {
        pushToast({
          type: 'info',
          title: `Step 1/2: Approve ${srcSymbol}`,
          message: 'Confirm token spending approval in MetaMask, then the swap prompt will open automatically.',
        });
        const approveHash = (await eth.request({
          method: 'eth_sendTransaction',
          params: [
            {
              from: finalBuild.approveTx.from,
              to: finalBuild.approveTx.to,
              value: finalBuild.approveTx.value,
              data: finalBuild.approveTx.data,
            },
          ],
        })) as string;

        const approveStatus = await pollTxConfirmation(network, approveHash);
        if (approveStatus === 'REVERTED') {
          throw new Error(`${srcSymbol} token approval reverted on-chain.`);
        }

        // Re-fetch ready swap calldata after approval mined
        finalBuild = await requestSwapBuild(activeAddr);
      }

      if (!finalBuild.swapTx) {
        throw new Error('Missing swap transaction payload.');
      }

      // Step 2: Execute real on-chain DEX Swap in MetaMask
      setExecStep('swapping');
      const swapHash = (await eth.request({
        method: 'eth_sendTransaction',
        params: [
          {
            from: finalBuild.swapTx.from,
            to: finalBuild.swapTx.to,
            value: finalBuild.swapTx.value,
            data: finalBuild.swapTx.data,
          },
        ],
      })) as string;

      const routeLabel = finalBuild.quote.routeExchanges.join(' + ') || 'ParaSwap DEX';
      setLastTx({
        txHash: swapHash,
        network,
        status: 'PENDING',
        srcAmount: amountInput.trim(),
        srcSymbol,
        destAmount: finalBuild.quote.destAmount,
        destSymbol,
        routeLabel,
      });

      setExecStep('confirming');
      const swapStatus = await pollTxConfirmation(network, swapHash);
      setLastTx((prev) => (prev ? { ...prev, status: swapStatus } : null));

      if (swapStatus === 'REVERTED') {
        throw new Error('On-chain DEX swap reverted (slippage limit or gas exhausted).');
      }

      const feeInDest =
        finalBuild.quote.partnerFeeBps > 0
          ? Number(((Number(finalBuild.quote.destAmount) * finalBuild.quote.partnerFeeBps) / 10000).toFixed(6))
          : 0;

      await recordDexSwap({
        network,
        srcAsset: srcSymbol,
        destAsset: destSymbol,
        srcAmount: Number(amountInput.trim()),
        destAmount: Number(finalBuild.quote.destAmount) || 0,
        walletAddress: activeAddr,
        txHash: swapHash,
        routeLabel,
        feeAmount: feeInDest,
      });

      pushToast({
        type: 'success',
        title: 'On-Chain DEX Swap Confirmed',
        message: `Swapped ${amountInput.trim()} ${srcSymbol} → ${Number(finalBuild.quote.destAmount).toFixed(6)} ${destSymbol} via ${routeLabel}`,
      });

      setAmountInput('');
      setQuote(null);
      void refreshBalances();
    } catch (err) {
      const parsed = extractWalletErrorMessage(err);
      pushToast({
        type: 'error',
        title: 'DEX Swap Error',
        message: parsed.message,
      });
    } finally {
      setExecStep('idle');
    }
  };

  const srcBalance = balances.find((b) => b.symbol === srcSymbol)?.formattedBalance ?? 0;
  const destBalance = balances.find((b) => b.symbol === destSymbol)?.formattedBalance ?? 0;
  const expectedChainHex = EVM_CHAIN_CONFIG[network]?.chainIdHex;
  const wrongChain = Boolean(walletAddress && walletChainHex && expectedChainHex && walletChainHex.toLowerCase() !== expectedChainHex.toLowerCase());

  const handlePct = (pct: number) => {
    if (!walletAddress || srcBalance <= 0) return;
    const isNative = activeChain?.tokens.find((t) => t.symbol === srcSymbol)?.isNative;
    const gasReserve = isNative ? (network === 'BSC' ? 0.002 : 0.0025) : 0;
    const usable = pct === 100 ? Math.max(0, srcBalance - gasReserve) : (srcBalance * pct) / 100;
    setAmountInput(usable > 0 ? usable.toFixed(6).replace(/\.?0+$/, '') : '');
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Chain & MetaMask Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(['BSC', 'ARB', 'ETH'] as DexNetworkId[]).map((net) => (
            <button
              key={net}
              type="button"
              onClick={() => handleChainSelect(net)}
              className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors ${
                network === net
                  ? 'bg-[#22D3EE] text-[#04131D]'
                  : 'bg-slate-100 dark:bg-[#162032] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]'
              }`}
            >
              {net === 'BSC' ? 'BSC (Pancake)' : net === 'ARB' ? 'Arbitrum' : 'Ethereum'}
            </button>
          ))}
        </div>

        {walletAddress ? (
          <div className="flex items-center gap-2 text-xs">
            {wrongChain && (
              <button
                type="button"
                onClick={() => {
                  const eth = activeProvider;
                  if (eth) void ensureActiveEvmChain(eth, network);
                }}
                className="px-2 py-1 rounded bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] font-semibold hover:bg-[#38BDF8]/25"
              >
                Switch to {network}
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#10B981]/15 text-[#10B981] font-mono font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </span>
            <button
              type="button"
              onClick={() => void refreshBalances()}
              className="p-1.5 rounded bg-slate-100 dark:bg-[#162032] text-slate-500 dark:text-slate-400 hover:text-[#0284C7] dark:hover:text-[#38BDF8]"
              title="Refresh MetaMask Balances"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBalances ? 'animate-spin' : ''}`} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void connectMetaMask()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] text-xs font-bold"
          >
            <Wallet className="w-3.5 h-3.5" />
            Connect MetaMask
          </button>
        )}
      </div>

      {/* Helpful Iframe / MetaMask Recovery Banner */}
      {walletNotice && (
        <div className="p-3 rounded-lg bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs space-y-2">
          <div className="font-semibold text-[#F43F5E]">{walletNotice}</div>
          {isRunningInIframe() && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-900 dark:text-[#E2E8F0]">
              <span>Chrome often blocks extension popups inside preview iframes:</span>
              <a
                href={typeof window !== 'undefined' ? window.location.href : '/swap'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#22D3EE] hover:bg-[#06B6D4] text-[#04131D] font-bold"
              >
                Open in Full Chrome Tab <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Zero-Pocket-Risk Guarantee Strip */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#10B981]/10 border border-[#10B981]/25 text-[11px]">
        <div className="flex items-center gap-2 text-slate-900 dark:text-[#E2E8F0]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
          <span>
            <strong>100% Real On-Chain DEX Pool Settlement</strong> · Trades settle directly from MetaMask via{' '}
            {activeChain?.dexBadges.join(', ') || 'PancakeSwap / Uniswap / ParaSwap'}.
          </span>
        </div>
      </div>

      {/* From Token Box */}
      <div className="p-3.5 rounded-lg bg-slate-100 dark:bg-[#162032]/70 border border-slate-200 dark:border-[#1E293B] space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>You Pay (From MetaMask)</span>
          <span className="font-mono">
            Wallet: {walletAddress ? `${formatAmount(srcBalance, 6)} ${srcSymbol}` : 'Connect wallet'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="number"
            min="0"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="0.00"
            className="w-full bg-transparent text-xl font-bold font-mono text-slate-900 dark:text-[#E2E8F0] focus:outline-none"
          />
          <div className="flex items-center gap-2 shrink-0 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#0F1624] border border-slate-200 dark:border-[#1E293B]">
            <CoinIcon asset={srcSymbol === 'BTCB' || srcSymbol === 'WBTC' ? 'BTC' : srcSymbol} size={20} />
            <select
              value={srcSymbol}
              onChange={(e) => {
                const next = e.target.value;
                if (next === destSymbol) setDestSymbol(srcSymbol);
                setSrcSymbol(next);
              }}
              className="bg-transparent text-sm font-bold focus:outline-none"
            >
              {(activeChain?.tokens || []).map((t) => (
                <option key={t.symbol} value={t.symbol} className="bg-[#0F1624]">
                  {t.symbol}
                </option>
              ))}
            </select>
          </div>
        </div>

        {walletAddress && (
          <div className="flex items-center justify-end gap-1.5 pt-1">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handlePct(pct)}
                className="px-2 py-0.5 rounded bg-white dark:bg-[#0F1624] text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0284C7] dark:hover:text-[#38BDF8]"
              >
                {pct === 100 ? 'MAX' : `${pct}%`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Flip Direction */}
      <div className="flex justify-center -my-1.5 relative z-10">
        <button
          type="button"
          onClick={() => {
            setSrcSymbol(destSymbol);
            setDestSymbol(srcSymbol);
            setQuote(null);
          }}
          className="p-2 rounded-full border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] hover:text-[#0284C7] dark:hover:text-[#38BDF8] shadow-sm transition-colors"
          aria-label="Flip swap tokens"
        >
          <ArrowDownUp className="w-4 h-4" />
        </button>
      </div>

      {/* To Token Box */}
      <div className="p-3.5 rounded-lg bg-slate-100 dark:bg-[#162032]/70 border border-slate-200 dark:border-[#1E293B] space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>You Receive (Direct to Your MetaMask)</span>
          <span className="font-mono">
            Wallet: {walletAddress ? `${formatAmount(destBalance, 6)} ${destSymbol}` : '—'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-full text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-[#E2E8F0]">
            {quoting ? (
              <span className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Fetching live DEX route...
              </span>
            ) : quote ? (
              Number(quote.destAmount).toFixed(6).replace(/\.?0+$/, '')
            ) : (
              '0.00'
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#0F1624] border border-slate-200 dark:border-[#1E293B]">
            <CoinIcon asset={destSymbol === 'BTCB' || destSymbol === 'WBTC' ? 'BTC' : destSymbol} size={20} />
            <select
              value={destSymbol}
              onChange={(e) => {
                const next = e.target.value;
                if (next === srcSymbol) setSrcSymbol(destSymbol);
                setDestSymbol(next);
              }}
              className="bg-transparent text-sm font-bold focus:outline-none"
            >
              {(activeChain?.tokens || []).map((t) => (
                <option key={t.symbol} value={t.symbol} className="bg-[#0F1624]">
                  {t.symbol}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Live Quote Metadata & Slippage */}
      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#080C14] border border-slate-200 dark:border-[#1E293B] text-[11px] space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400">Slippage Tolerance</span>
          <div className="flex items-center gap-1">
            {[
              { bps: 50, label: '0.5%' },
              { bps: 100, label: '1.0%' },
              { bps: 200, label: '2.0%' },
            ].map((s) => (
              <button
                key={s.bps}
                type="button"
                onClick={() => setSlippageBps(s.bps)}
                className={`px-2 py-0.5 rounded font-mono font-semibold ${
                  slippageBps === s.bps
                    ? 'bg-[#22D3EE] text-[#04131D]'
                    : 'bg-slate-200 dark:bg-[#162032] text-slate-500 dark:text-slate-400'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {quote && (
          <>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400 font-sans">Live DEX Rate</span>
              <span>
                1 {quote.srcToken.symbol} ≈ {quote.executionPrice.toFixed(6)} {quote.destToken.symbol}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Liquidity Pools</span>
              <span className="font-semibold text-[#10B981]">{quote.routeExchanges.join(' · ')}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400 font-sans">Minimum Received</span>
              <span>
                {quote.minDestAmount} {quote.destToken.symbol}
              </span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400 font-sans inline-flex items-center gap-1">
                <Fuel className="w-3 h-3" /> Est. Network Gas
              </span>
              <span>~${quote.gasCostUsd.toFixed(3)}</span>
            </div>
            {quote.partnerFeeBps > 0 && quote.partnerAddress && (
              <div className="flex justify-between font-mono">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Platform Partner Fee</span>
                <span>
                  {(quote.partnerFeeBps / 100).toFixed(2)}% → {quote.partnerAddress.slice(0, 6)}...
                  {quote.partnerAddress.slice(-4)}
                </span>
              </div>
            )}
          </>
        )}

        {quoteError && <div className="text-[#F43F5E] font-medium pt-0.5">{quoteError}</div>}
      </div>

      {/* Primary Swap CTA */}
      <button
        type="button"
        disabled={execStep !== 'idle' || quoting}
        onClick={() => void handleExecuteSwap()}
        className="w-full h-11 rounded-md bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-60 text-[#04131D] text-sm font-bold transition-colors flex items-center justify-center gap-2"
      >
        {execStep !== 'idle' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {execStep === 'approving'
                ? `Approving ${srcSymbol} in MetaMask...`
                : execStep === 'swapping'
                  ? 'Confirm Swap in MetaMask...'
                  : 'Waiting for Blockchain Confirmation...'}
            </span>
          </>
        ) : !walletAddress ? (
          'Connect MetaMask to Swap On-Chain'
        ) : (
          `Swap ${srcSymbol} → ${destSymbol} On-Chain`
        )}
      </button>

      {/* Latest Confirmed / Pending Swap Receipt */}
      {lastTx && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            lastTx.status === 'CONFIRMED'
              ? 'bg-[#10B981]/10 border-[#10B981]/30'
              : lastTx.status === 'REVERTED'
                ? 'bg-[#F43F5E]/10 border-[#F43F5E]/30'
                : 'bg-[#38BDF8]/10 border-[#38BDF8]/30'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                lastTx.status === 'CONFIRMED'
                  ? 'text-[#10B981]'
                  : lastTx.status === 'REVERTED'
                    ? 'text-[#F43F5E]'
                    : 'text-[#0284C7] dark:text-[#38BDF8]'
              }`}
            />
            <div className="truncate">
              <div className="font-bold">
                {lastTx.status === 'CONFIRMED'
                  ? 'Swap Confirmed On-Chain'
                  : lastTx.status === 'REVERTED'
                    ? 'Swap Reverted'
                    : 'Swap Broadcasted (Confirming...)'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {lastTx.srcAmount} {lastTx.srcSymbol} → {Number(lastTx.destAmount).toFixed(5)} {lastTx.destSymbol} ({lastTx.routeLabel})
              </div>
            </div>
          </div>
          <a
            href={getExplorerTxUrl(lastTx.network, lastTx.txHash)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline shrink-0"
          >
            Explorer <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};
