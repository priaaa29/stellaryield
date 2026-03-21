'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { useVaultState } from '../hooks/useVaultState';
import { useContractCall } from '../hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { vaultDeposit, getVaultAllocations } from '../lib/contracts';
import { parseAmount, formatAmount } from '../lib/stellar';
import { useQuery } from '@tanstack/react-query';

export default function VaultDeposit() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: vaultState } = useVaultState(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();
  const [amountStr, setAmountStr] = useState('');

  const { data: allocations = [] } = useQuery({
    queryKey: ['vault-allocations'],
    queryFn: getVaultAllocations,
    staleTime: 30_000,
  });

  const parsedAmount = amountStr ? parseAmount(amountStr) : 0n;

  const handleDeposit = async () => {
    if (!publicKey || !amountStr || parsedAmount <= 0n) return;
    await execute(async () => {
      const result = await vaultDeposit(publicKey, parsedAmount);
      queryClient.invalidateQueries({ queryKey: ['vault-state'] });
      setAmountStr('');
      return result;
    });
  };

  const canSubmit = isConnected && amountStr && parsedAmount > 0n && state.status === 'idle';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Deposit to Vault</h3>

      {/* Amount input */}
      <div className="space-y-1">
        <label className="text-sm text-surface-400">USDC Amount</label>
        <input
          type="number"
          min="0"
          placeholder="0.0"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          className="input-field"
        />
      </div>

      {/* Allocation preview */}
      {allocations.length > 0 && parsedAmount > 0n && (
        <div className="rounded-lg bg-surface-800 border border-surface-700 px-4 py-3 space-y-2">
          <p className="font-mono text-[10px] text-surface-500 uppercase tracking-widest mb-2">
            Allocation Preview
          </p>
          {allocations.map((alloc, i) => {
            const allocated = (parsedAmount * BigInt(alloc.weightBps)) / 10000n;
            return (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="font-mono text-surface-400 truncate max-w-[60%]">
                  {`${alloc.pairedToken.slice(0, 6)}…`}
                </span>
                <span className="font-mono text-stellar-400">
                  {formatAmount(allocated)} USDC
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Current vault deposit info */}
      {vaultState && vaultState.userDeposit > 0n && (
        <div className="flex items-center justify-between text-xs font-mono text-surface-500">
          <span>Your current deposit</span>
          <span className="text-surface-300">{formatAmount(vaultState.userDeposit)} USDC</span>
        </div>
      )}

      <button
        onClick={handleDeposit}
        disabled={!canSubmit}
        className="btn-primary w-full"
      >
        {!isConnected ? 'Connect wallet to deposit' : 'Deposit to Vault'}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
