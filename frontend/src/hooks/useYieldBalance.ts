'use client';
import { useQuery } from '@tanstack/react-query';
import { getYieldBalance } from '../lib/contracts';

export function useYieldBalance(userAddress: string | null) {
  return useQuery<bigint>({
    queryKey: ['yield-balance', userAddress],
    queryFn: () => getYieldBalance(userAddress!),
    enabled: !!userAddress,
    staleTime: 10_000,
    refetchInterval: 10_000,
    retry: 2,
  });
}
