'use client';

import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { usePoolState } from '@/hooks/usePoolState';
import { useContractCall } from '@/hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { withdraw } from '@/lib/contracts';
import { parseAmount, formatAmount } from '@/lib/stellar';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL } from '@/lib/constants';

export default function WithdrawForm() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: poolState } = usePoolState(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();

  const [sharesStr, setSharesStr] = useState('');

  const handleMax = useCallback(() => {
    if (poolState?.userShares) {
      setSharesStr(formatAmount(poolState.userShares));
    }
  }, [poolState]);

  const preview = (() => {
    if (!poolState || !sharesStr) return null;
    const shares = parseAmount(sharesStr);
    const { reserveA, reserveB, totalShares } = poolState;
    if (totalShares === 0n || shares === 0n) return null;
    return {
      amountA: (shares * reserveA) / totalShares,
      amountB: (shares * reserveB) / totalShares,
    };
  })();

  const handleWithdraw = async () => {
    if (!publicKey || !sharesStr) return;
    const shares = parseAmount(sharesStr);
    await execute(async () => {
      const result = await withdraw(publicKey, shares);
      queryClient.invalidateQueries({ queryKey: ['poolState'] });
      queryClient.invalidateQueries({ queryKey: ['tokenBalance'] });
      setSharesStr('');
      return result;
    });
  };

  const canSubmit = isConnected && sharesStr && state.status === 'idle';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Withdraw Liquidity</h3>

      <div className="space-y-1">
        <label className="text-sm text-surface-400">LP Shares to Withdraw</label>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            placeholder="0.0"
            value={sharesStr}
            onChange={(e) => setSharesStr(e.target.value)}
            className="input-field"
          />
          <button onClick={handleMax} className="btn-secondary text-xs whitespace-nowrap">
            Max
          </button>
        </div>
        {poolState && (
          <p className="text-xs text-surface-500">
            Balance: <span className="font-mono">{formatAmount(poolState.userShares)} LP</span>
          </p>
        )}
      </div>

      {preview && (
        <div className="bg-surface-800 rounded-lg px-4 py-3 text-sm space-y-1">
          <p className="text-surface-400">You will receive:</p>
          <p className="font-mono text-white">
            {formatAmount(preview.amountA)} <span className="text-surface-400">{TOKEN_A_SYMBOL}</span>
          </p>
          <p className="font-mono text-white">
            {formatAmount(preview.amountB)} <span className="text-surface-400">{TOKEN_B_SYMBOL}</span>
          </p>
        </div>
      )}

      <button
        onClick={handleWithdraw}
        disabled={!canSubmit}
        className="btn-primary w-full"
      >
        {!isConnected ? 'Connect wallet to withdraw' : 'Withdraw'}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
