'use client';
import { useQuery } from '@tanstack/react-query';
import { getVaultState, VaultState } from '../lib/contracts';

export function useVaultState(userAddress: string | null) {
  return useQuery<VaultState>({
    queryKey: ['vault-state', userAddress],
    queryFn: () => getVaultState(userAddress || undefined),
    staleTime: 5_000,
    refetchInterval: 10_000,
    retry: 2,
  });
}
