'use client';

import { useState, useCallback } from 'react';

export type TxStatus = 'idle' | 'signing' | 'submitting' | 'polling' | 'success' | 'error';

export interface TxState {
  status: TxStatus;
  txHash: string | null;
  error: string | null;
}

interface UseContractCallReturn {
  state: TxState;
  execute: (fn: () => Promise<any>) => Promise<void>;
  reset: () => void;
}

const INITIAL_STATE: TxState = {
  status: 'idle',
  txHash: null,
  error: null,
};

export function useContractCall(): UseContractCallReturn {
  const [state, setState] = useState<TxState>(INITIAL_STATE);

  const execute = useCallback(async (fn: () => Promise<any>) => {
    setState({ status: 'signing', txHash: null, error: null });
    try {
      setState((s) => ({ ...s, status: 'submitting' }));
      const result = await fn();
      setState({ status: 'success', txHash: result?.hash ?? null, error: null });
    } catch (err: any) {
      const message =
        err?.message?.includes('User declined')
          ? 'Transaction rejected by user'
          : err?.message || 'Transaction failed';
      setState({ status: 'error', txHash: null, error: message });
    }
  }, []);

  const reset = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  return { state, execute, reset };
}
