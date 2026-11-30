export interface Eip1193Provider {
  isMetaMask?: boolean;
  isPhantom?: boolean;
  isCoinbaseWallet?: boolean;
  providers?: Eip1193Provider[];
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

interface Eip6963ProviderDetail {
  info?: {
    uuid?: string;
    name?: string;
    rdns?: string;
  };
  provider?: Eip1193Provider;
}

const discoveredProviders = new Map<string, Eip6963ProviderDetail>();
let eip6963Initialized = false;

export function initEip6963Discovery() {
  if (typeof window === 'undefined' || eip6963Initialized) return;
  eip6963Initialized = true;

  window.addEventListener('eip6963:announceProvider', ((event: CustomEvent<Eip6963ProviderDetail>) => {
    const detail = event.detail;
    if (detail?.provider && detail.info?.rdns) {
      discoveredProviders.set(detail.info.rdns.toLowerCase(), detail);
    }
  }) as EventListener);

  window.dispatchEvent(new Event('eip6963:requestProvider'));
}

export async function discoverMetaMaskProvider(): Promise<Eip1193Provider | null> {
  if (typeof window === 'undefined') return null;
  initEip6963Discovery();
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  // Brief micro-tick so EIP-6963 extensions can announce if not cached yet
  if (discoveredProviders.size === 0) {
    await new Promise((r) => setTimeout(r, 60));
  }

  const mm6963 =
    discoveredProviders.get('io.metamask') ||
    discoveredProviders.get('io.metamask.flask') ||
    Array.from(discoveredProviders.values()).find((d) =>
      d.info?.name?.toLowerCase().includes('metamask')
    );
  if (mm6963?.provider) return mm6963.provider;

  const winEth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
  if (!winEth) return null;

  if (Array.isArray(winEth.providers) && winEth.providers.length > 0) {
    const mmLegacy =
      winEth.providers.find((p) => p.isMetaMask && !p.isPhantom && !p.isCoinbaseWallet) ||
      winEth.providers.find((p) => p.isMetaMask) ||
      winEth.providers[0];
    if (mmLegacy) return mmLegacy;
  }

  return winEth;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function extractWalletErrorMessage(err: unknown): { code?: number; message: string } {
  if (err instanceof Error) {
    const anyErr = err as Error & { code?: number; data?: { message?: string } };
    const code = typeof anyErr.code === 'number' ? anyErr.code : undefined;
    const msg = anyErr.data?.message || anyErr.message || 'MetaMask request failed.';
    return { code, message: formatFriendlyWalletError(code, msg) };
  }

  if (err && typeof err === 'object') {
    const obj = err as { code?: unknown; message?: unknown; data?: { message?: unknown } };
    const code = typeof obj.code === 'number' ? obj.code : undefined;
    const rawMsg =
      typeof obj.data?.message === 'string'
        ? obj.data.message
        : typeof obj.message === 'string'
          ? obj.message
          : 'MetaMask request failed.';
    return { code, message: formatFriendlyWalletError(code, rawMsg) };
  }

  return { message: typeof err === 'string' && err ? err : 'MetaMask request failed.' };
}

function formatFriendlyWalletError(code: number | undefined, rawMsg: string): string {
  const lower = rawMsg.toLowerCase();
  if (code === -32002 || lower.includes('already pending')) {
    return 'A MetaMask approval popup is already waiting. Click the MetaMask fox icon in your browser toolbar to unlock/confirm it.';
  }
  if (code === 4001 || lower.includes('user rejected')) {
    if (isRunningInIframe()) {
      return 'MetaMask connection was rejected or blocked inside the embedded preview frame. Unlock MetaMask or click "Open in Full Tab" below.';
    }
    return 'You rejected the connection prompt in MetaMask. Click Connect again and approve in the MetaMask popup.';
  }
  if (lower.includes('locked') || lower.includes('unlock')) {
    return 'Your MetaMask wallet is locked. Click the MetaMask extension icon and enter your password first.';
  }
  return rawMsg;
}

export async function connectMetaMaskAccount(): Promise<{
  provider: Eip1193Provider;
  account: string;
  chainIdHex: string | null;
}> {
  const provider = await discoverMetaMaskProvider();
  if (!provider) {
    throw new Error(
      isRunningInIframe()
        ? 'MetaMask extension is not accessible inside the embedded preview frame. Click "Open in Full Tab" to connect MetaMask directly.'
        : 'MetaMask browser extension not detected. Install/enable MetaMask in Chrome first.'
    );
  }

  // Try existing authorized accounts first (no popup required if already connected & unlocked)
  try {
    const existing = (await provider.request({ method: 'eth_accounts' })) as string[];
    if (Array.isArray(existing) && typeof existing[0] === 'string' && existing[0]) {
      const chainHex = ((await provider.request({ method: 'eth_chainId' })) as string) || null;
      return { provider, account: existing[0], chainIdHex: chainHex };
    }
  } catch {
    // proceed to explicit eth_requestAccounts
  }

  const accs = (await provider.request({ method: 'eth_requestAccounts' })) as string[];
  const account = Array.isArray(accs) ? accs[0] : '';
  if (!account) {
    throw new Error('No MetaMask account returned. Unlock MetaMask and select an account.');
  }
  const chainHex = ((await provider.request({ method: 'eth_chainId' })) as string) || null;
  return { provider, account, chainIdHex: chainHex };
}
