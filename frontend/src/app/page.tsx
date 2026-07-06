'use client';

import { useEffect, useState, useCallback } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { getAgreement } from '@/lib/contract';
import WalletConnector from '@/components/WalletConnector';
import EscrowDashboard from '@/components/EscrowDashboard';
import type { EscrowAgreement } from '@/types';

export default function Home() {
  const { publicKey, isConnected, isFreighterInstalled } = useWallet();
  const [agreement, setAgreement] = useState<EscrowAgreement | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAgreement = useCallback(async () => {
    if (!publicKey) return;
    setLoading(true);
    try {
      const data = await getAgreement(publicKey);
      setAgreement(data);
    } catch {
      setAgreement(null);
    } finally {
      setLoading(false);
    }
  }, [publicKey]);

  useEffect(() => {
    fetchAgreement();
  }, [fetchAgreement, isConnected]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Decentralized Escrow
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Trustless escrow with dispute resolution on Stellar Soroban
        </p>
      </header>

      <div className="mb-6">
        <WalletConnector />
      </div>

      {!isFreighterInstalled && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center shadow-sm">
          <p className="text-gray-500">Install Freighter to interact with this dApp.</p>
        </div>
      )}

      {isConnected && publicKey && (
        <>
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
            </div>
          )}

          {!loading && (
            <EscrowDashboard
              agreement={agreement}
              publicKey={publicKey}
              onRefresh={fetchAgreement}
            />
          )}

          <footer className="mt-8 text-center text-xs text-gray-400">
            Network: Stellar Testnet &middot; Smart Contract: Soroban
          </footer>
        </>
      )}
    </div>
  );
}
