export type TradeMode = 'spot' | 'cross' | 'isolated';
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'LIMIT' | 'MARKET' | 'STOP_LIMIT';
export type OrderStatus = 'OPEN' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELED';

export interface MarketTicker {
  symbol: string;       // e.g. 'BTC/USDT'
  rawSymbol: string;    // e.g. 'BTCUSDT'
  baseAsset: string;    // e.g. 'BTC'
  quoteAsset: string;   // e.g. 'USDT'
  name: string;         // e.g. 'Bitcoin'
  price: number;
  open24h: number;
  change24h: number;
  changePercent24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  quoteVolume24h: number;
  tags: string[];
  category: 'Layer 1' | 'DeFi' | 'Layer 2' | 'Meme' | 'Payments' | 'Exchange';
  isNew?: boolean;
  tickSize: number;
  stepSize: number;
  leverageMax: number;
}

export interface OrderBookLevel {
  price: number;
  amount: number;
  total: number;
}

export interface OrderBookSnapshot {
  symbol: string;
  lastUpdateId: number;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  spread: number;
  spreadPercent: number;
}

export interface MarketTrade {
  id: string;
  symbol: string;
  price: number;
  amount: number;
  time: number;
  isBuyerMaker: boolean;
}

export interface CandleBar {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
}

export interface UserProfile {
  uid: string;
  cryptoxUid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  vipLevel: 'Regular User' | 'VIP 1' | 'VIP 2' | 'VIP 3';
  kycStatus: 'Unverified' | 'Verified' | 'Verified Plus';
  country: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WalletBalance {
  userId: string;
  asset: string;
  spotAvailable: number;
  spotLocked: number;
  fundingAvailable: number;
  marginCollateral: number;
  marginBorrowed: number;
  marginInterest: number;
  updatedAt?: unknown;
}

export interface TradeOrder {
  userId: string;
  orderId: string;
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  tradeMode: TradeMode;
  side: OrderSide;
  type: OrderType;
  price: number;
  stopPrice: number;
  amount: number;
  filledAmount: number;
  total: number;
  fee: number;
  feeAsset: string;
  leverage: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExecutedTrade {
  id?: string;
  userId: string;
  orderId: string;
  symbol: string;
  tradeMode: TradeMode;
  side: OrderSide;
  price: number;
  amount: number;
  total: number;
  fee: number;
  feeAsset: string;
  role: 'MAKER' | 'TAKER';
  createdAt?: unknown;
}

export interface TransferRecord {
  id?: string;
  userId: string;
  type: 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER' | 'CONVERT' | 'BORROW' | 'REPAY';
  asset: string;
  toAsset: string;
  amount: number;
  toAmount: number;
  network: string;
  address: string;
  txHash: string;
  fromAccount: string;
  toAccount: string;
  fee: number;
  status: 'COMPLETED' | 'PENDING' | 'REJECTED';
  createdAt?: unknown;
}

export interface WithdrawalRequest {
  requestId: string;
  userId: string;
  userEmail: string;
  asset: string;
  network: string;
  address: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: 'PENDING' | 'COMPLETED' | 'REJECTED';
  payoutTxHash: string;
  adminNote: string;
  processedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SecuritySettings {
  userId: string;
  twoFactorEnabled: boolean;
  totpSecretMasked: string;
  antiPhishingCode: string;
  withdrawalWhitelistEnabled: boolean;
  loginAlerts: boolean;
  updatedAt?: unknown;
}

export interface ApiKeyRecord {
  id?: string;
  userId: string;
  label: string;
  apiKey: string;
  permissions: string[];
  ipRestriction: string;
  status: 'ACTIVE' | 'REVOKED';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type KycDocumentType = 'PASSPORT' | 'NATIONAL_ID' | 'DRIVERS_LICENSE';

export interface KycSubmission {
  userId: string;
  fullName: string;
  dateOfBirth: string;
  nationality: string;
  country: string;
  documentType: KycDocumentType;
  documentNumberMasked: string;
  addressLine: string;
  city: string;
  postalCode: string;
  tier: 'Verified' | 'Verified Plus';
  status: 'VERIFIED';
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface OnChainVerifyResult {
  verified: boolean;
  network: string;
  asset: string;
  amount: number;
  confirmations: number;
  blockNumber: number;
  from: string;
  to: string;
  txHash: string;
  explorerUrl: string;
  reason?: string;
}

export interface CustodyConfig {
  evmAddress: string;
  btcAddress: string;
  source: 'env' | 'firestore' | 'unconfigured';
  updatedBy?: string;
  updatedAt?: unknown;
}

export type DexNetworkId = 'BSC' | 'ARB' | 'ETH';

export interface DexTokenInfo {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  isNative?: boolean;
}

export interface DexChainCatalog {
  network: DexNetworkId;
  chainId: number;
  name: string;
  nativeSymbol: string;
  explorerUrl: string;
  dexBadges: string[];
  tokens: DexTokenInfo[];
}

export interface DexWalletTokenBalance {
  symbol: string;
  address: string;
  decimals: number;
  formattedBalance: number;
}

export interface DexQuoteResult {
  aggregator: 'ParaSwap' | '0x';
  network: DexNetworkId;
  chainId: number;
  srcToken: DexTokenInfo;
  destToken: DexTokenInfo;
  srcAmount: string;
  destAmount: string;
  minDestAmount: string;
  executionPrice: number;
  routeExchanges: string[];
  gasCostUsd: number;
  partnerFeeBps: number;
  partnerAddress: string;
  spender: string;
  explorerUrl: string;
}

export interface DexEvmTxPayload {
  from: string;
  to: string;
  value: string;
  data: string;
  chainId: number;
}

export interface DexSwapBuildResult {
  needsApproval: boolean;
  spender: string;
  approveTx?: DexEvmTxPayload;
  swapTx?: DexEvmTxPayload;
  quote: DexQuoteResult;
}

export interface PriceAlertItem {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  active: boolean;
  triggeredAt?: number;
  createdAt: number;
}

