'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  isFreighterInstalled,
  connectWallet,
  getPublicKey,
  getNetwork,
} from '@/lib/wallet';
import type { WalletState } from '@/types';

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    publicKey: null,
    isConnected: false,
    isConnecting: false,
    network: null,
    isFreighterInstalled: false,
  });

  useEffect(() => {
    const installed = isFreighterInstalled();
    setState((prev) => ({ ...prev, isFreighterInstalled: installed }));

    if (installed) {
      checkExistingConnection();
    }
  }, []);

  async function checkExistingConnection() {
    try {
      const { isConnected } = await window.freighter!.isConnected();
      if (isConnected) {
        const publicKey = await getPublicKey();
        const network = await getNetwork();
        setState((prev) => ({
          ...prev,
          publicKey,
          isConnected: true,
          network: network.network,
        }));
      }
    } catch {
      // not yet connected
    }
  }

  const connect = useCallback(async () => {
    setState((prev) => ({ ...prev, isConnecting: true }));
    try {
      const { publicKey } = await connectWallet();
      const network = await getNetwork();
      setState((prev) => ({
        ...prev,
        publicKey,
        isConnected: true,
        isConnecting: false,
        network: network.network,
      }));
    } catch (err) {
      setState((prev) => ({ ...prev, isConnecting: false }));
      throw err;
    }
  }, []);

  const disconnect = useCallback(() => {
    setState((prev) => ({
      publicKey: null,
      isConnected: false,
      isConnecting: false,
      network: null,
      isFreighterInstalled: prev.isFreighterInstalled,
    }));
  }, []);

  return { ...state, connect, disconnect };
}
