'use client';

import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { getPoolState, getSwapQuote, PoolState } from '@/lib/contracts';

export function usePoolState(userAddress: string | null): UseQueryResult<PoolState> {
  return useQuery({
    queryKey: ['poolState', userAddress],
    queryFn: () => getPoolState(userAddress ?? undefined),
    staleTime: 5_000,
    refetchInterval: 10_000,
    retry: 2,
  });
}

export function useSwapQuote(
  sellA: boolean,
  amountIn: bigint
): UseQueryResult<bigint> {
  return useQuery({
    queryKey: ['swapQuote', sellA, amountIn.toString()],
    queryFn: () => getSwapQuote(sellA, amountIn),
    staleTime: 3_000,
    enabled: amountIn > 0n,
    retry: 1,
  });
}
