'use client';

import type { EscrowAgreement } from '@/types';
import { Status } from '@/types';
import MilestoneTimeline from './MilestoneTimeline';
import ActionButtons from './ActionButtons';
import { useState } from 'react';
import { deposit, releaseMilestone, raiseDispute, resolveDispute } from '@/lib/contract';

interface Props {
  agreement: EscrowAgreement | null;
  publicKey: string;
  onRefresh: () => void;
}

const statusConfig: Record<Status, { label: string; color: string; bg: string }> = {
  [Status.Pending]: {
    label: 'Pending',
    color: 'text-yellow-800',
    bg: 'bg-yellow-100',
  },
  [Status.Funded]: {
    label: 'Funded',
    color: 'text-blue-800',
    bg: 'bg-blue-100',
  },
  [Status.Completed]: {
    label: 'Completed',
    color: 'text-green-800',
    bg: 'bg-green-100',
  },
  [Status.Disputed]: {
    label: 'Disputed',
    color: 'text-red-800',
    bg: 'bg-red-100',
  },
  [Status.Refunded]: {
    label: 'Refunded',
    color: 'text-gray-800',
    bg: 'bg-gray-100',
  },
};

function formatBalance(amount: string): string {
  const n = Number(amount) / 1e7;
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 7 });
}

export default function EscrowDashboard({ agreement, publicKey, onRefresh }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!agreement) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
        <p className="text-gray-500">No escrow agreement found. Deploy and initialize a contract to get started.</p>
      </div>
    );
  }

  const cfg = statusConfig[agreement.status];
  const isClient = publicKey === agreement.client;
  const isArbiter = publicKey === agreement.arbiter;

  async function handleAction(action: string, ...args: any[]) {
    setLoading(action);
    setError(null);
    try {
      switch (action) {
        case 'deposit':
          await deposit(publicKey, args[0]);
          break;
        case 'release':
          await releaseMilestone(publicKey);
          break;
        case 'dispute':
          await raiseDispute(publicKey);
          break;
        case 'resolve':
          await resolveDispute(publicKey, args[0]);
          break;
      }
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Transaction failed');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Escrow Agreement</h2>
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${cfg.bg} ${cfg.color}`}>
              {cfg.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Balance</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {agreement.amount === '0' ? '—' : `${formatBalance(agreement.amount)} XLM`}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Milestone</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{agreement.current_milestone}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Token</p>
            <p className="mt-1 truncate font-mono text-sm text-gray-900" title={agreement.token}>
              {agreement.token}
            </p>
          </div>
        </div>

        <div className="border-t border-gray-100 px-6 py-4">
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="font-medium text-gray-500">Client</p>
              <p className="mt-0.5 font-mono text-gray-900">
                {agreement.client.slice(0, 8)}...{agreement.client.slice(-6)}
              </p>
              {isClient && (
                <span className="inline-block rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700">
                  You
                </span>
              )}
            </div>
            <div>
              <p className="font-medium text-gray-500">Provider</p>
              <p className="mt-0.5 font-mono text-gray-900">
                {agreement.provider.slice(0, 8)}...{agreement.provider.slice(-6)}
              </p>
            </div>
            <div>
              <p className="font-medium text-gray-500">Arbiter</p>
              <p className="mt-0.5 font-mono text-gray-900">
                {agreement.arbiter.slice(0, 8)}...{agreement.arbiter.slice(-6)}
              </p>
              {isArbiter && (
                <span className="inline-block rounded bg-purple-50 px-1.5 py-0.5 text-xs font-medium text-purple-700">
                  You
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <MilestoneTimeline current={agreement.current_milestone} status={agreement.status} />

      <ActionButtons
        status={agreement.status}
        isClient={isClient}
        isArbiter={isArbiter}
        loading={loading}
        onAction={handleAction}
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
