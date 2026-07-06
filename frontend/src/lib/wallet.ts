export interface Freighter {
  getPublicKey: () => Promise<{ publicKey: string }>;
  isConnected: () => Promise<{ isConnected: boolean }>;
  signTransaction: (
    xdr: string,
    opts?: { networkPassphrase?: string }
  ) => Promise<{ signedTxXdr: string }>;
  getNetwork: () => Promise<{
    network: string;
    networkPassphrase: string;
  }>;
  connect: () => Promise<{ publicKey: string }>;
}

declare global {
  interface Window {
    freighter?: Freighter;
  }
}

export function isFreighterInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  return !!window.freighter;
}

export async function getPublicKey(): Promise<string> {
  if (!isFreighterInstalled()) {
    throw new Error('Freighter wallet not installed');
  }
  const { publicKey } = await window.freighter!.getPublicKey();
  return publicKey;
}

export async function connectWallet(): Promise<{ publicKey: string }> {
  if (!isFreighterInstalled()) {
    throw new Error('Freighter wallet not installed');
  }
  return window.freighter!.connect();
}

export async function signTransaction(
  xdr: string,
  networkPassphrase: string
): Promise<string> {
  if (!isFreighterInstalled()) {
    throw new Error('Freighter wallet not installed');
  }
  const { signedTxXdr } = await window.freighter!.signTransaction(xdr, {
    networkPassphrase,
  });
  return signedTxXdr;
}

export async function getNetwork(): Promise<{
  network: string;
  networkPassphrase: string;
}> {
  if (!isFreighterInstalled()) {
    throw new Error('Freighter wallet not installed');
  }
  return window.freighter!.getNetwork();
}
