'use client';

import { Status } from '@/types';

interface Props {
  current: number;
  status: Status;
}

const milestones = [
  { id: 0, label: 'Agreed', description: 'Contract initialized' },
  { id: 1, label: 'Funded', description: 'Client deposited funds' },
  { id: 2, label: 'Completed', description: 'Funds released' },
];

function getMilestoneStatus(id: number, current: number, status: Status) {
  if (status === Status.Disputed) {
    return id === 1 ? 'current' : id < 1 ? 'done' : 'upcoming';
  }
  if (status === Status.Completed) {
    return id <= current ? 'done' : 'upcoming';
  }
  if (id < current) return 'done';
  if (id === current) return 'current';
  return 'upcoming';
}

function StatusDot({ status }: { status: string }) {
  if (status === 'done') {
    return (
      <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-green-500 ring-4 ring-green-100">
        <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </div>
    );
  }
  if (status === 'current') {
    return (
      <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-blue-500 bg-white ring-4 ring-blue-100">
        <div className="h-3 w-3 rounded-full bg-blue-500" />
      </div>
    );
  }
  return (
    <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300 bg-white">
      <div className="h-2.5 w-2.5 rounded-full bg-gray-300" />
    </div>
  );
}

export default function MilestoneTimeline({ current, status }: Props) {
  const showDisputed = status === Status.Disputed;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-sm font-semibold uppercase tracking-wide text-gray-500">
        Milestone Timeline
      </h3>

      <div className="relative">
        {milestones.map((ms, i) => {
          const msStatus = getMilestoneStatus(ms.id, current, status);

          return (
            <div key={ms.id} className="relative flex items-start gap-4 pb-8 last:pb-0">
              {i < milestones.length - 1 && (
                <div
                  className={`absolute left-4 top-8 h-full w-0.5 -translate-x-1/2 ${
                    msStatus === 'done' || (msStatus === 'current' && !showDisputed)
                      ? 'bg-green-300'
                      : 'bg-gray-200'
                  }`}
                />
              )}

              <StatusDot status={msStatus} />

              <div className="min-w-0 pt-1">
                <p
                  className={`text-sm font-semibold ${
                    msStatus === 'upcoming' ? 'text-gray-400' : 'text-gray-900'
                  }`}
                >
                  {ms.label}
                </p>
                <p
                  className={`text-xs ${
                    msStatus === 'upcoming' ? 'text-gray-400' : 'text-gray-500'
                  }`}
                >
                  {ms.description}
                </p>
              </div>
            </div>
          );
        })}

        {showDisputed && (
          <div className="relative flex items-start gap-4">
            <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-red-500 bg-red-50 ring-4 ring-red-100">
              <svg className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <div className="min-w-0 pt-1">
              <p className="text-sm font-semibold text-red-600">Disputed</p>
              <p className="text-xs text-red-500">Awaiting arbiter resolution</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
