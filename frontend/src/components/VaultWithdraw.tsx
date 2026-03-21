'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { useVaultState } from '../hooks/useVaultState';
import { useContractCall } from '../hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { vaultWithdraw } from '../lib/contracts';
import { parseAmount, formatAmount } from '../lib/stellar';

export default function VaultWithdraw() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: vaultState } = useVaultState(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();
  const [amountStr, setAmountStr] = useState('');

  const parsedAmount = amountStr ? parseAmount(amountStr) : 0n;
  const userDeposit = vaultState?.userDeposit ?? 0n;

  const handleMax = () => {
    if (userDeposit > 0n) setAmountStr(formatAmount(userDeposit));
  };

  const handleWithdraw = async () => {
    if (!publicKey || !amountStr || parsedAmount <= 0n) return;
    await execute(async () => {
      const result = await vaultWithdraw(publicKey, parsedAmount);
      queryClient.invalidateQueries({ queryKey: ['vault-state'] });
      setAmountStr('');
      return result;
    });
  };

  const canSubmit =
    isConnected &&
    amountStr &&
    parsedAmount > 0n &&
    parsedAmount <= userDeposit &&
    state.status === 'idle';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Withdraw from Vault</h3>

      {/* Current deposit */}
      <div className="rounded-lg bg-surface-800 border border-surface-700 px-4 py-3 flex items-center justify-between">
        <span className="font-mono text-xs text-surface-500 uppercase tracking-widest">
          Deposited
        </span>
        <span className="font-mono text-sm font-bold text-stellar-400">
          {formatAmount(userDeposit)} USDC
        </span>
      </div>

      {/* Amount input */}
      <div className="space-y-1">
        <label className="text-sm text-surface-400">Amount to Withdraw</label>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            placeholder="0.0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            className="input-field"
          />
          <button
            onClick={handleMax}
            disabled={userDeposit === 0n}
            className="btn-secondary text-xs whitespace-nowrap"
          >
            Max
          </button>
        </div>
        {parsedAmount > userDeposit && userDeposit > 0n && (
          <p className="text-xs font-mono text-red-400 mt-1">
            Amount exceeds your deposit
          </p>
        )}
      </div>

      <button
        onClick={handleWithdraw}
        disabled={!canSubmit}
        className="btn-primary w-full"
      >
        {!isConnected ? 'Connect wallet to withdraw' : 'Withdraw from Vault'}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
