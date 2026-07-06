export enum Status {
  Pending = 'Pending',
  Funded = 'Funded',
  Completed = 'Completed',
  Disputed = 'Disputed',
  Refunded = 'Refunded',
}

export interface EscrowAgreement {
  client: string;
  provider: string;
  arbiter: string;
  token: string;
  amount: string;
  status: Status;
  current_milestone: number;
}

export interface WalletState {
  publicKey: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  network: string | null;
  isFreighterInstalled: boolean;
}

export type EscrowAction = 'deposit' | 'release' | 'dispute' | 'resolve';
