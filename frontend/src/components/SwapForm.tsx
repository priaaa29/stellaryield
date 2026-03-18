'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWalletContext } from './Providers';
import { usePoolState } from '@/hooks/usePoolState';
import { useSwapQuote } from '@/hooks/usePoolState';
import { useContractCall } from '@/hooks/useContractCall';
import TransactionStatus from './TransactionStatus';
import { swap } from '@/lib/contracts';
import { parseAmount, formatAmount } from '@/lib/stellar';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL } from '@/lib/constants';

const SLIPPAGE_OPTIONS = [0.5, 1, 3];

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SwapForm() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: poolState } = usePoolState(publicKey);
  const { state, execute, reset } = useContractCall();
  const queryClient = useQueryClient();

  const [sellA, setSellA] = useState(true);
  const [amountInStr, setAmountInStr] = useState('');
  const [slippage, setSlippage] = useState(1);

  const debouncedAmountIn = useDebouncedValue(parseAmount(amountInStr), 400);
  const { data: quote, isFetching: quoteFetching } = useSwapQuote(sellA, debouncedAmountIn);

  const fromSymbol = sellA ? TOKEN_A_SYMBOL : TOKEN_B_SYMBOL;
  const toSymbol = sellA ? TOKEN_B_SYMBOL : TOKEN_A_SYMBOL;

  const priceImpact = (() => {
    if (!poolState || !quote || debouncedAmountIn === 0n) return null;
    const { reserveA, reserveB } = poolState;
    if (reserveA === 0n || reserveB === 0n) return null;
    const spotPrice = sellA
      ? Number(reserveB) / Number(reserveA)
      : Number(reserveA) / Number(reserveB);
    const executionPrice = Number(quote) / Number(debouncedAmountIn);
    return Math.abs(spotPrice - executionPrice) / spotPrice * 100;
  })();

  const priceImpactClass =
    priceImpact === null
      ? ''
      : priceImpact < 1
      ? 'text-vault-400'
      : priceImpact < 5
      ? 'text-yellow-400'
      : 'text-red-400';

  const minOut = quote
    ? (quote * BigInt(Math.floor((100 - slippage) * 100))) / 10000n
    : 0n;

  const handleSwap = async () => {
    if (!publicKey || !amountInStr || !quote) return;
    await execute(async () => {
      const result = await swap(publicKey, sellA, debouncedAmountIn, minOut);
      queryClient.invalidateQueries({ queryKey: ['poolState'] });
      queryClient.invalidateQueries({ queryKey: ['tokenBalance'] });
      setAmountInStr('');
      return result;
    });
  };

  const canSubmit = isConnected && amountInStr && quote && quote > 0n && state.status === 'idle';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Swap</h3>

      {/* Direction toggle */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-mono text-surface-300">
          {fromSymbol} → {toSymbol}
        </span>
        <button
          onClick={() => { setSellA(!sellA); setAmountInStr(''); }}
          className="btn-secondary text-xs px-2 py-1"
          title="Flip direction"
        >
          ⇌
        </button>
      </div>

      {/* Input */}
      <div className="space-y-1">
        <label className="text-sm text-surface-400">You pay ({fromSymbol})</label>
        <input
          type="number"
          min="0"
          placeholder="0.0"
          value={amountInStr}
          onChange={(e) => setAmountInStr(e.target.value)}
          className="input-field"
        />
      </div>

      {/* Output */}
      <div className="space-y-1">
        <label className="text-sm text-surface-400">You receive ({toSymbol})</label>
        <div className="input-field flex items-center text-surface-300">
          {quoteFetching ? (
            <span className="text-surface-500 animate-pulse">Calculating...</span>
          ) : quote && debouncedAmountIn > 0n ? (
            formatAmount(quote)
          ) : (
            <span className="text-surface-500">0.0</span>
          )}
        </div>
      </div>

      {/* Price impact */}
      {priceImpact !== null && (
        <div className={`text-sm ${priceImpactClass}`}>
          Price impact: {priceImpact.toFixed(2)}%
          {priceImpact >= 5 && (
            <span className="ml-2 text-xs">(High impact — proceed with caution)</span>
          )}
        </div>
      )}

      {/* Slippage tolerance */}
      <div className="space-y-1">
        <p className="text-xs text-surface-400">Slippage tolerance</p>
        <div className="flex gap-2">
          {SLIPPAGE_OPTIONS.map((pct) => (
            <button
              key={pct}
              onClick={() => setSlippage(pct)}
              className={`text-xs px-3 py-1 rounded-lg border transition-colors ${
                slippage === pct
                  ? 'bg-stellar-600 border-stellar-500 text-white'
                  : 'bg-surface-800 border-surface-700 text-surface-400 hover:text-surface-200'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      {quote && debouncedAmountIn > 0n && (
        <div className="text-xs text-surface-500">
          Min received: <span className="font-mono">{formatAmount(minOut)} {toSymbol}</span>
        </div>
      )}

      <button
        onClick={handleSwap}
        disabled={!canSubmit}
        className="btn-primary w-full"
      >
        {!isConnected ? 'Connect wallet to swap' : 'Swap'}
      </button>

      <TransactionStatus state={state} onReset={reset} />
    </div>
  );
}
