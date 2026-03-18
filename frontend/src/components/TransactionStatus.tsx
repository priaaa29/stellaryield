'use client';

import { TxState } from '@/hooks/useContractCall';
import { STELLAR_EXPERT_URL } from '@/lib/constants';

interface Props {
  state: TxState;
  onReset?: () => void;
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4 text-stellar-400" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export default function TransactionStatus({ state, onReset }: Props) {
  if (state.status === 'idle') return null;

  if (state.status === 'signing') {
    return (
      <div className="flex items-center gap-2 mt-3 text-sm text-surface-300">
        <Spinner />
        <span>Waiting for wallet signature...</span>
      </div>
    );
  }

  if (state.status === 'submitting') {
    return (
      <div className="flex items-center gap-2 mt-3 text-sm text-surface-300">
        <Spinner />
        <span>Submitting transaction...</span>
      </div>
    );
  }

  if (state.status === 'polling') {
    return (
      <div className="flex items-center gap-2 mt-3 text-sm text-surface-300">
        <Spinner />
        <span>Confirming on network...</span>
      </div>
    );
  }

  if (state.status === 'success') {
    return (
      <div className="flex items-center gap-2 mt-3 text-sm text-vault-400">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span>Transaction confirmed</span>
        {state.txHash && (
          <a
            href={`${STELLAR_EXPERT_URL}/tx/${state.txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-stellar-400 hover:text-stellar-300 underline"
          >
            {state.txHash.slice(0, 8)}...
          </a>
        )}
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="mt-3 space-y-1">
        <div className="flex items-center gap-2 text-sm text-red-400">
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span>{state.error}</span>
        </div>
        {onReset && (
          <button onClick={onReset} className="text-xs text-surface-400 hover:text-surface-200 underline">
            Try Again
          </button>
        )}
      </div>
    );
  }

  return null;
}
