const EVM_RPCS: Record<string, { url: string; nativeAsset: string; explorer: string }> = {
  ETH: {
    url: 'https://ethereum-rpc.publicnode.com',
    nativeAsset: 'ETH',
    explorer: 'https://etherscan.io',
  },
  BSC: {
    url: 'https://bsc-rpc.publicnode.com',
    nativeAsset: 'BNB',
    explorer: 'https://bscscan.com',
  },
  ARB: {
    url: 'https://arbitrum-one-rpc.publicnode.com',
    nativeAsset: 'ETH',
    explorer: 'https://arbiscan.io',
  },
};

// Strictly allowlisted canonical mainnet token contracts per chain
const TOKEN_CONTRACTS_BY_NET: Record<string, Record<string, { asset: string; decimals: number }>> = {
  ETH: {
    '0xdac17f958d2ee523a2206206994597c13d831ec7': { asset: 'USDT', decimals: 6 },
    '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': { asset: 'USDC', decimals: 6 },
  },
  BSC: {
    '0x55d398326f99059ff775485246999027b3197955': { asset: 'USDT', decimals: 18 },
    '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d': { asset: 'USDC', decimals: 18 },
  },
  ARB: {
    '0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9': { asset: 'USDT', decimals: 6 },
    '0xaf88d065e77c8cc2239327c5edb3a432268e5831': { asset: 'USDC', decimals: 6 },
  },
};

const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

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

async function rpcCall<T>(url: string, method: string, params: unknown[]): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const json = (await res.json()) as { result?: T; error?: { message?: string } };
    if (json.error) throw new Error(json.error.message || 'RPC returned error');
    return json.result as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyOnChainDeposit(params: {
  network: string;
  asset: string;
  txHash: string;
  expectedAddress: string;
}): Promise<OnChainVerifyResult> {
  const network = params.network.toUpperCase().trim();
  const asset = params.asset.toUpperCase().trim();
  const txHash = params.txHash.trim();
  const expectedAddress = params.expectedAddress.trim();

  if (!expectedAddress) {
    throw new Error('Exchange custody wallet address is not configured for this network.');
  }

  if (network === 'BTC') {
    if (asset !== 'BTC') {
      throw new Error('Only BTC deposits are supported on the Bitcoin mainnet network.');
    }
    if (!/^[a-fA-F0-9]{64}$/.test(txHash)) {
      throw new Error('Invalid Bitcoin transaction hash format (expected 64 hex characters).');
    }
    if (!/^(bc1[a-zA-Z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(expectedAddress)) {
      throw new Error('Configured exchange Bitcoin custody wallet address is invalid.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const [txRes, tipRes] = await Promise.all([
        fetch(`https://blockstream.info/api/tx/${txHash}`, { signal: controller.signal }),
        fetch('https://blockstream.info/api/blocks/tip/height', { signal: controller.signal }),
      ]);
      if (!txRes.ok) {
        throw new Error('Bitcoin transaction not found on mainnet mempool or blockchain.');
      }
      const txData = (await txRes.json()) as {
        txid: string;
        status?: { confirmed?: boolean; block_height?: number };
        vout?: Array<{ value: number; scriptpubkey_address?: string }>;
      };
      const tipHeight = tipRes.ok ? Number(await tipRes.text()) : 0;
      const confirmed = Boolean(txData.status?.confirmed);
      const blockHeight = txData.status?.block_height || 0;
      const confirmations = confirmed && tipHeight >= blockHeight ? tipHeight - blockHeight + 1 : 0;

      if (!confirmed || confirmations < 1) {
        throw new Error('Bitcoin transaction is unconfirmed. Wait for at least 1 block confirmation.');
      }

      const outs = txData.vout || [];
      const matchingSats = outs
        .filter((o) => o.scriptpubkey_address === expectedAddress)
        .reduce((sum, o) => sum + (Number(o.value) || 0), 0);

      const amountBtc = Number((matchingSats / 1e8).toFixed(8));
      if (amountBtc <= 0) {
        throw new Error(
          `No BTC output in this transaction was sent to the official CryptoX exchange wallet (${expectedAddress}).`
        );
      }

      return {
        verified: true,
        network: 'BTC',
        asset: 'BTC',
        amount: amountBtc,
        confirmations,
        blockNumber: blockHeight,
        from: 'Bitcoin Mainnet UTXO',
        to: expectedAddress,
        txHash: txData.txid,
        explorerUrl: `https://blockstream.info/tx/${txData.txid}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  const evm = EVM_RPCS[network];
  if (!evm) {
    throw new Error(`Unsupported verification network: ${network}. Supported: ETH, BSC, ARB, BTC.`);
  }

  if (!/^0x[a-fA-F0-9]{40}$/.test(expectedAddress)) {
    throw new Error(`Configured exchange ${network} custody wallet address is invalid.`);
  }
  const normalizedTarget = expectedAddress.toLowerCase();

  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    throw new Error(`Invalid ${network} transaction hash (expected 0x followed by 64 hex characters).`);
  }

  const [tx, receipt, latestBlockHex] = await Promise.all([
    rpcCall<{
      hash: string;
      from: string;
      to: string | null;
      value: string;
      blockNumber: string | null;
    } | null>(evm.url, 'eth_getTransactionByHash', [txHash]),
    rpcCall<{
      status: string;
      blockNumber: string;
      logs: Array<{ address: string; topics: string[]; data: string }>;
    } | null>(evm.url, 'eth_getTransactionReceipt', [txHash]),
    rpcCall<string>(evm.url, 'eth_blockNumber', []),
  ]);

  if (!tx || !receipt || !tx.blockNumber) {
    throw new Error(`Transaction ${txHash.slice(0, 14)}... not found or still pending on ${network} mainnet.`);
  }

  if (receipt.status !== '0x1') {
    throw new Error(`Transaction reverted on ${network} mainnet.`);
  }

  const txBlock = parseInt(receipt.blockNumber, 16);
  const latestBlock = parseInt(latestBlockHex, 16);
  const confirmations = Math.max(1, latestBlock - txBlock + 1);

  // Native currency check (ETH on ETH/ARB, BNB on BSC)
  if (asset === evm.nativeAsset) {
    const valueWei = BigInt(tx.value || '0x0');
    if (valueWei <= 0n) {
      throw new Error(`No native ${asset} value transferred in transaction on ${network}.`);
    }
    if (!tx.to || tx.to.toLowerCase() !== normalizedTarget) {
      throw new Error(
        `Transaction recipient (${tx.to || 'contract creation'}) does not match the official CryptoX exchange wallet (${expectedAddress}).`
      );
    }
    const amount = Number(valueWei) / 1e18;
    return {
      verified: true,
      network,
      asset,
      amount: Number(amount.toFixed(8)),
      confirmations,
      blockNumber: txBlock,
      from: tx.from,
      to: expectedAddress,
      txHash: tx.hash,
      explorerUrl: `${evm.explorer}/tx/${tx.hash}`,
    };
  }

  // Strictly allowlisted ERC-20 / BEP-20 Transfer log check targeting the exchange custody address
  const chainTokens = TOKEN_CONTRACTS_BY_NET[network] || {};
  const assetSupportedOnNet = Object.values(chainTokens).some((t) => t.asset === asset);
  if (!assetSupportedOnNet) {
    throw new Error(
      `${asset} token deposits are not enabled on ${network}. Use ETH, BNB, BTC, USDT, or USDC on supported networks.`
    );
  }

  let matchedUnits = 0n;
  let matchedDecimals = 6;
  let senderAddr = tx.from;

  for (const log of receipt.logs || []) {
    if (log.topics?.[0]?.toLowerCase() !== TRANSFER_TOPIC) continue;
    const contractInfo = chainTokens[log.address.toLowerCase()];
    if (!contractInfo || contractInfo.asset !== asset) continue;

    const toTopic = log.topics[2];
    if (!toTopic || toTopic.length < 66) continue;
    const toAddr = `0x${toTopic.slice(26)}`.toLowerCase();
    if (toAddr !== normalizedTarget) continue;

    const rawVal = BigInt(log.data || '0x0');
    if (rawVal <= 0n) continue;

    matchedUnits += rawVal;
    matchedDecimals = contractInfo.decimals;
    if (log.topics[1] && log.topics[1].length >= 66) {
      senderAddr = `0x${log.topics[1].slice(26)}`;
    }
  }

  if (matchedUnits <= 0n) {
    throw new Error(
      `No verified ${asset} transfer sent to the official CryptoX exchange wallet (${expectedAddress}) was found in this ${network} transaction.`
    );
  }

  const amount = Number(matchedUnits) / 10 ** matchedDecimals;
  return {
    verified: true,
    network,
    asset,
    amount: Number(amount.toFixed(8)),
    confirmations,
    blockNumber: txBlock,
    from: senderAddr,
    to: expectedAddress,
    txHash: tx.hash,
    explorerUrl: `${evm.explorer}/tx/${tx.hash}`,
  };
}
