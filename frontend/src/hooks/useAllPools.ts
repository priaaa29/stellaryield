'use client';
import { useQuery } from '@tanstack/react-query';
import { getAllPools, PoolInfo } from '../lib/contracts';

export function useAllPools() {
  return useQuery<PoolInfo[]>({
    queryKey: ['all-pools'],
    queryFn: () => getAllPools(),
    staleTime: 15_000,
    refetchInterval: 15_000,
    retry: 2,
  });
}
