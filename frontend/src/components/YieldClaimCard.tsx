'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { useVaultState } from '../hooks/useVaultState';
import { useYieldBalance } from '../hooks/useYieldBalance';
import { useContractCall } from '../hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { vaultClaimYield } from '../lib/contracts';
import { formatAmount } from '../lib/stellar';

/** Smoothly animates a bigint value by interpolating through intermediate display strings. */
function AnimatedAmount({ value }: { value: bigint }) {
  const [display, setDisplay] = useState(formatAmount(value));

  useEffect(() => {
    setDisplay(formatAmount(value));
  }, [value]);

  return (
    <span className="tabular-nums transition-all duration-500 ease-out">{display}</span>
  );
}

export default function YieldClaimCard() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: vaultState } = useVaultState(publicKey);
  const { data: yieldBalance = 0n } = useYieldBalance(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();

  const pendingYield = vaultState?.pendingYield ?? 0n;

  const handleClaim = async () => {
    if (!publicKey) return;
    await execute(async () => {
      const result = await vaultClaimYield(publicKey);
      queryClient.invalidateQueries({ queryKey: ['vault-state'] });
      queryClient.invalidateQueries({ queryKey: ['yield-balance'] });
      return result;
    });
  };

  const canClaim = isConnected && pendingYield > 0n && state.status === 'idle';

  return (
    <div className="rounded-xl border border-surface-800 bg-[#0d1526] p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-surface-100 text-base">Yield Rewards</h3>
          <p className="font-mono text-xs text-surface-600 mt-0.5 uppercase tracking-widest">
            YIELD token earnings
          </p>
        </div>
        {/* Pulse indicator when there is pending yield */}
        {pendingYield > 0n && (
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-vault-400 animate-pulse" />
            <span className="font-mono text-xs text-vault-400 uppercase tracking-widest">
              Claimable
            </span>
          </span>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg bg-surface-900 border border-surface-800 px-4 py-3">
          <p className="font-mono text-[10px] text-surface-600 uppercase tracking-widest mb-1">
            Pending
          </p>
          <p className="font-mono text-xl font-bold text-vault-400">
            <AnimatedAmount value={pendingYield} />
          </p>
          <p className="font-mono text-xs text-surface-600 mt-0.5">YIELD</p>
        </div>
        <div className="rounded-lg bg-surface-900 border border-surface-800 px-4 py-3">
          <p className="font-mono text-[10px] text-surface-600 uppercase tracking-widest mb-1">
            Balance
          </p>
          <p className="font-mono text-xl font-bold text-stellar-400">
            <AnimatedAmount value={yieldBalance} />
          </p>
          <p className="font-mono text-xs text-surface-600 mt-0.5">YIELD</p>
        </div>
      </div>

      {/* Claim button */}
      <button
        onClick={handleClaim}
        disabled={!canClaim}
        className="btn-primary w-full"
      >
        {!isConnected
          ? 'Connect wallet to claim'
          : pendingYield === 0n
          ? 'No rewards to claim'
          : `Claim ${formatAmount(pendingYield)} YIELD`}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
