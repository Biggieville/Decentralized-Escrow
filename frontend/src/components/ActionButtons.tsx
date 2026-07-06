'use client';

import { Status } from '@/types';
import { useState } from 'react';

interface Props {
  status: Status;
  isClient: boolean;
  isArbiter: boolean;
  loading: string | null;
  onAction: (action: string, ...args: any[]) => void;
}

export default function ActionButtons({ status, isClient, isArbiter, loading, onAction }: Props) {
  const [depositAmount, setDepositAmount] = useState('');
  const [resolveAmount, setResolveAmount] = useState('');

  if (status === Status.Pending && isClient) {
    return (
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-blue-900">Deposit Funds</h3>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-blue-700">Amount (stroops)</label>
            <input
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="e.g. 10000000 for 1 XLM"
              className="mt-1 block w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
          </div>
          <button
            onClick={() => onAction('deposit', BigInt(depositAmount || '0'))}
            disabled={loading === 'deposit' || !depositAmount}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === 'deposit' && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            Deposit
          </button>
        </div>
      </div>
    );
  }

  if (status === Status.Funded) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        {isClient && (
          <>
            <button
              onClick={() => onAction('release')}
              disabled={loading === 'release'}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading === 'release' && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              Release Milestone
            </button>
            <button
              onClick={() => onAction('dispute')}
              disabled={loading === 'dispute'}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading === 'dispute' && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
              )}
              Raise Dispute
            </button>
          </>
        )}
        {!isClient && (
          <button
            onClick={() => onAction('dispute')}
            disabled={loading === 'dispute'}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === 'dispute' && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
            )}
            Raise Dispute
          </button>
        )}
      </div>
    );
  }

  if (status === Status.Disputed && isArbiter) {
    return (
      <div className="rounded-xl border border-purple-200 bg-purple-50 p-6 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-purple-900">Resolve Dispute</h3>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-purple-700">Allocation to Provider (stroops)</label>
            <input
              type="number"
              value={resolveAmount}
              onChange={(e) => setResolveAmount(e.target.value)}
              placeholder="e.g. 6000000"
              className="mt-1 block w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
            />
          </div>
          <button
            onClick={() => onAction('resolve', BigInt(resolveAmount || '0'))}
            disabled={loading === 'resolve' || !resolveAmount}
            className="flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === 'resolve' && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            Resolve
          </button>
        </div>
      </div>
    );
  }

  if (status === Status.Disputed && !isArbiter) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-600">
        A dispute has been raised. Waiting for the arbiter to resolve it.
      </div>
    );
  }

  if (status === Status.Completed) {
    return (
      <div className="rounded-lg bg-green-50 px-4 py-3 text-center text-sm font-medium text-green-700">
        This escrow has been completed successfully.
      </div>
    );
  }

  if (status === Status.Refunded) {
    return (
      <div className="rounded-lg bg-gray-50 px-4 py-3 text-center text-sm font-medium text-gray-600">
        This escrow has been refunded.
      </div>
    );
  }

  return null;
}
