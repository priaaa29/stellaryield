'use client';
import { useQuery } from '@tanstack/react-query';
import { pollEvents, PoolEvent } from '../lib/events';

export function useEventStream(contractIds: string[]) {
  return useQuery<PoolEvent[]>({
    queryKey: ['events', contractIds],
    queryFn: async () => {
      // Use a ledger ~100 blocks ago as start (each Stellar ledger ~5s)
      const startLedger = Math.max(1, (Date.now() / 5000) | 0 - 100);
      const allEvents: PoolEvent[] = [];
      for (const id of contractIds) {
        const events = await pollEvents(id, startLedger, 50);
        allEvents.push(...events);
      }
      // Sort by timestamp desc, keep last 50
      return allEvents.sort((a, b) => b.timestamp - a.timestamp).slice(0, 50);
    },
    staleTime: 5_000,
    refetchInterval: 5_000,
    retry: 1,
    initialData: [],
  });
}
