'use client';

import { useEventStream } from '../hooks/useEventStream';
import { PoolEvent } from '../lib/events';

const EVENT_COLORS: Record<PoolEvent['type'], string> = {
  deposit: '#14b8a6',      // teal / stellar-400
  withdraw: '#f59e0b',     // amber
  swap: '#6366f1',         // indigo
  vault_deposit: '#8b5cf6',// violet
  yield_claim: '#22c55e',  // green
  unknown: '#64748b',      // slate
};

const EVENT_LABELS: Record<PoolEvent['type'], string> = {
  deposit: 'Deposit',
  withdraw: 'Withdraw',
  swap: 'Swap',
  vault_deposit: 'Vault Deposit',
  yield_claim: 'Yield Claim',
  unknown: 'Event',
};

function shortAddr(addr: string) {
  if (!addr || addr.length < 10) return addr || '—';
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

function timeAgo(timestamp: number): string {
  const diff = Math.floor((Date.now() - timestamp) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function EventTypeIcon({ type }: { type: PoolEvent['type'] }) {
  const color = EVENT_COLORS[type];
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
      style={{ backgroundColor: `${color}22`, border: `1px solid ${color}55` }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

interface EventStreamProps {
  contractIds: string[];
  title?: string;
}

export default function EventStream({ contractIds, title = 'Recent Events' }: EventStreamProps) {
  const { data: events = [] } = useEventStream(contractIds);

  return (
    <div className="rounded-xl border border-surface-800 bg-[#0d1526] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-surface-800 flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-surface-100 text-base">{title}</h3>
          <p className="font-mono text-xs text-surface-600 mt-0.5 uppercase tracking-widest">
            Live · auto-refreshing
          </p>
        </div>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-stellar-500 animate-pulse" />
          <span className="font-mono text-xs text-surface-600">{events.length}</span>
        </span>
      </div>

      {/* Event list */}
      <div className="divide-y divide-surface-800 max-h-80 overflow-y-auto">
        {events.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="font-mono text-xs text-surface-600 uppercase tracking-[0.3em]">
              No events yet
            </p>
            <p className="text-surface-500 text-sm mt-2">
              Events will appear here as they occur on-chain.
            </p>
          </div>
        ) : (
          events.map((event, i) => (
            <div
              key={`${event.txHash}-${i}`}
              className="flex items-center gap-3 px-5 py-3 hover:bg-surface-800/50 transition-colors"
            >
              <EventTypeIcon type={event.type} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: EVENT_COLORS[event.type] }}
                  >
                    {EVENT_LABELS[event.type]}
                  </span>
                  {event.txHash && (
                    <span className="font-mono text-[10px] text-surface-600">
                      {shortAddr(event.txHash)}
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs text-surface-500 truncate mt-0.5">
                  {shortAddr(event.contractId)}
                </p>
              </div>
              <span className="font-mono text-[10px] text-surface-600 shrink-0 ml-2">
                {timeAgo(event.timestamp)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
