export function formatPrice(price: number, tickSize = 0.01): string {
  if (!Number.isFinite(price)) return '0.00';
  if (price === 0) return '0.00';
  let decimals = 2;
  if (tickSize < 1) {
    const str = tickSize.toString();
    if (str.includes('e-')) {
      decimals = parseInt(str.split('e-')[1], 10);
    } else if (str.includes('.')) {
      decimals = str.split('.')[1].length;
    }
  } else {
    decimals = 0;
  }
  return price.toLocaleString('en-US', {
    minimumFractionDigits: Math.min(decimals, 8),
    maximumFractionDigits: Math.min(decimals, 8),
  });
}

export function formatRawPrice(price: number, tickSize = 0.01): string {
  if (!Number.isFinite(price)) return '0.00';
  let decimals = 2;
  if (tickSize < 1) {
    const str = tickSize.toString();
    if (str.includes('e-')) {
      decimals = parseInt(str.split('e-')[1], 10);
    } else if (str.includes('.')) {
      decimals = str.split('.')[1].length;
    }
  } else {
    decimals = 0;
  }
  return price.toFixed(Math.min(decimals, 8));
}

export function formatAmount(amount: number, maxDecimals = 5): string {
  if (!Number.isFinite(amount)) return '0';
  if (amount === 0) return '0.00';
  if (amount >= 1000) {
    return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  return amount.toFixed(maxDecimals).replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m));
}

export function formatCompactUsd(val: number): string {
  if (!Number.isFinite(val)) return '$0.00';
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(2)}K`;
  return `$${val.toFixed(2)}`;
}

export function formatUsd(val: number): string {
  if (!Number.isFinite(val)) return '$0.00';
  return val.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  let date: Date | null = null;
  if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'number') {
    date = new Date(ts);
  } else if (typeof ts === 'string') {
    date = new Date(ts);
  } else if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toISOString().replace('T', ' ').slice(0, 19);
}

export interface NetworkOption {
  id: string;
  name: string;
  fee: number;
  eta: string;
  prefix: string;
  chainIdHex?: string;
  explorerUrl?: string;
}

export const EVM_CHAIN_CONFIG: Record<
  string,
  {
    chainIdHex: string;
    chainName: string;
    rpcUrls: string[];
    nativeCurrency: { name: string; symbol: string; decimals: number };
    blockExplorerUrls: string[];
  }
> = {
  ETH: {
    chainIdHex: '0x1',
    chainName: 'Ethereum Mainnet',
    rpcUrls: ['https://ethereum-rpc.publicnode.com'],
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://etherscan.io'],
  },
  BSC: {
    chainIdHex: '0x38',
    chainName: 'BNB Smart Chain',
    rpcUrls: ['https://bsc-rpc.publicnode.com'],
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    blockExplorerUrls: ['https://bscscan.com'],
  },
  ARB: {
    chainIdHex: '0xa4b1',
    chainName: 'Arbitrum One',
    rpcUrls: ['https://arbitrum-one-rpc.publicnode.com'],
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://arbiscan.io'],
  },
};

export const ERC20_CONTRACTS: Record<string, Record<string, { address: string; decimals: number }>> = {
  ETH: {
    USDT: { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
    USDC: { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6 },
  },
  BSC: {
    USDT: { address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
    USDC: { address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
  },
  ARB: {
    USDT: { address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', decimals: 6 },
    USDC: { address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6 },
  },
};

export const NETWORK_OPTIONS: Record<string, NetworkOption[]> = {
  USDT: [
    { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.29, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
    { id: 'ETH', name: 'Ethereum (ERC20)', fee: 4.5, eta: '~3 mins · Live RPC Verified', prefix: '0x74', chainIdHex: '0x1', explorerUrl: 'https://etherscan.io' },
    { id: 'ARB', name: 'Arbitrum One', fee: 0.15, eta: '~30 secs · Live RPC Verified', prefix: '0x74', chainIdHex: '0xa4b1', explorerUrl: 'https://arbiscan.io' },
  ],
  USDC: [
    { id: 'ARB', name: 'Arbitrum One', fee: 0.15, eta: '~30 secs · Live RPC Verified', prefix: '0x74', chainIdHex: '0xa4b1', explorerUrl: 'https://arbiscan.io' },
    { id: 'ETH', name: 'Ethereum (ERC20)', fee: 4.5, eta: '~3 mins · Live RPC Verified', prefix: '0x74', chainIdHex: '0x1', explorerUrl: 'https://etherscan.io' },
    { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.29, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
  ],
  BTC: [
    { id: 'BTC', name: 'Bitcoin Mainnet', fee: 0.00018, eta: '~15 mins · Live Blockstream Verified', prefix: 'bc1q', explorerUrl: 'https://blockstream.info' },
    { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.000004, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
  ],
  ETH: [
    { id: 'ETH', name: 'Ethereum (ERC20)', fee: 0.0012, eta: '~3 mins · Live RPC Verified', prefix: '0x74', chainIdHex: '0x1', explorerUrl: 'https://etherscan.io' },
    { id: 'ARB', name: 'Arbitrum One', fee: 0.00008, eta: '~30 secs · Live RPC Verified', prefix: '0x74', chainIdHex: '0xa4b1', explorerUrl: 'https://arbiscan.io' },
    { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.00007, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
  ],
  BNB: [
    { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.0005, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
  ],
};

export const DEPOSIT_ASSETS = ['USDT', 'USDC', 'ETH', 'BNB', 'BTC'] as const;

export function getNetworksForAsset(asset: string): NetworkOption[] {
  return (
    NETWORK_OPTIONS[asset] || [
      { id: 'BSC', name: 'BNB Smart Chain (BEP20)', fee: 0.5, eta: '~1 min · Live RPC Verified', prefix: '0x74', chainIdHex: '0x38', explorerUrl: 'https://bscscan.com' },
      { id: 'ETH', name: 'Ethereum (ERC20)', fee: 2.0, eta: '~3 mins · Live RPC Verified', prefix: '0x74', chainIdHex: '0x1', explorerUrl: 'https://etherscan.io' },
      { id: 'ARB', name: 'Arbitrum One', fee: 0.15, eta: '~30 secs · Live RPC Verified', prefix: '0x74', chainIdHex: '0xa4b1', explorerUrl: 'https://arbiscan.io' },
    ]
  );
}

export function getCustodyAddressForNetwork(
  networkId: string,
  custody?: { evmAddress?: string; btcAddress?: string } | null
): string {
  if (!custody) return '';
  if (networkId.toUpperCase() === 'BTC') {
    return (custody.btcAddress || '').trim();
  }
  return (custody.evmAddress || '').trim();
}

export function decimalToBaseUnits(amountStr: string, decimals: number): bigint {
  const cleaned = amountStr.trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error('Enter a valid positive amount.');
  }
  const [whole, frac = ''] = cleaned.split('.');
  const paddedFrac = (frac + '0'.repeat(decimals)).slice(0, decimals);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(paddedFrac || '0');
}

export function encodeErc20TransferData(toAddress: string, amountUnits: bigint): string {
  const cleanTo = toAddress.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const amtHex = amountUnits.toString(16).padStart(64, '0');
  return `0xa9059cbb${cleanTo}${amtHex}`;
}

export function getExplorerTxUrl(network: string, txHash: string): string {
  const n = network.toUpperCase().replace(/^DEX_/, '');
  if (n === 'BSC') return `https://bscscan.com/tx/${txHash}`;
  if (n === 'ARB') return `https://arbiscan.io/tx/${txHash}`;
  if (n === 'BTC') return `https://blockstream.info/tx/${txHash}`;
  return `https://etherscan.io/tx/${txHash}`;
}
