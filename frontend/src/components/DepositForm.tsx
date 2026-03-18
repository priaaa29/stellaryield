'use client';

import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { usePoolState } from '@/hooks/usePoolState';
import { useContractCall } from '@/hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { deposit, getTokenBalance } from '@/lib/contracts';
import { parseAmount, formatAmount } from '@/lib/stellar';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL, TOKEN_A_CONTRACT_ID, TOKEN_B_CONTRACT_ID } from '@/lib/constants';

export default function DepositForm() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: poolState } = usePoolState(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();

  const [amountAStr, setAmountAStr] = useState('');
  const [amountBStr, setAmountBStr] = useState('');

  const handleMaxA = useCallback(async () => {
    if (!publicKey) return;
    const bal = await getTokenBalance(TOKEN_A_CONTRACT_ID, publicKey);
    setAmountAStr(formatAmount(bal));
  }, [publicKey]);

  const handleMaxB = useCallback(async () => {
    if (!publicKey) return;
    const bal = await getTokenBalance(TOKEN_B_CONTRACT_ID, publicKey);
    setAmountBStr(formatAmount(bal));
  }, [publicKey]);

  const estimatedShares = (() => {
    if (!poolState || !amountAStr || !amountBStr) return null;
    const amtA = parseAmount(amountAStr);
    const amtB = parseAmount(amountBStr);
    const { reserveA, reserveB, totalShares } = poolState;
    if (totalShares === 0n) {
      // first deposit: isqrt(a*b)
      const n = amtA * amtB;
      let x = n;
      let y = (x + 1n) / 2n;
      while (y < x) { x = y; y = (x + n / x) / 2n; }
      return x;
    }
    if (reserveA === 0n || reserveB === 0n) return null;
    const sharesA = (amtA * totalShares) / reserveA;
    const sharesB = (amtB * totalShares) / reserveB;
    return sharesA < sharesB ? sharesA : sharesB;
  })();

  const handleDeposit = async () => {
    if (!publicKey || !amountAStr || !amountBStr) return;
    const amtA = parseAmount(amountAStr);
    const amtB = parseAmount(amountBStr);
    await execute(async () => {
      const result = await deposit(publicKey, amtA, amtB);
      queryClient.invalidateQueries({ queryKey: ['poolState'] });
      queryClient.invalidateQueries({ queryKey: ['tokenBalance'] });
      setAmountAStr('');
      setAmountBStr('');
      return result;
    });
  };

  const canSubmit = isConnected && amountAStr && amountBStr && state.status === 'idle';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Deposit Liquidity</h3>

      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-sm text-surface-400">{TOKEN_A_SYMBOL} Amount</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="0.0"
              value={amountAStr}
              onChange={(e) => setAmountAStr(e.target.value)}
              className="input-field"
            />
            <button onClick={handleMaxA} className="btn-secondary text-xs whitespace-nowrap">
              Max
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-surface-400">{TOKEN_B_SYMBOL} Amount</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="0.0"
              value={amountBStr}
              onChange={(e) => setAmountBStr(e.target.value)}
              className="input-field"
            />
            <button onClick={handleMaxB} className="btn-secondary text-xs whitespace-nowrap">
              Max
            </button>
          </div>
        </div>
      </div>

      {estimatedShares !== null && estimatedShares > 0n && (
        <div className="bg-surface-800 rounded-lg px-4 py-2 text-sm text-surface-300">
          Estimated LP shares:{' '}
          <span className="font-mono text-white">{formatAmount(estimatedShares)}</span>
        </div>
      )}

      <button
        onClick={handleDeposit}
        disabled={!canSubmit}
        className="btn-primary w-full"
      >
        {!isConnected ? 'Connect wallet to deposit' : 'Deposit'}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
