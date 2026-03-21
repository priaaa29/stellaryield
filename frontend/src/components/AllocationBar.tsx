'use client';

interface AllocationSegment {
  label: string;
  weightBps: number;
  color: string;
}

interface AllocationBarProps {
  allocations: AllocationSegment[];
}

export default function AllocationBar({ allocations }: AllocationBarProps) {
  const total = allocations.reduce((sum, a) => sum + a.weightBps, 0);
  if (total === 0 || allocations.length === 0) {
    return (
      <div className="w-full">
        <div className="h-3 rounded-full bg-surface-800 w-full" />
        <p className="text-xs font-mono text-surface-600 mt-2">No allocations</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Bar */}
      <div className="flex h-3 rounded-full overflow-hidden w-full gap-px">
        {allocations.map((seg, i) => {
          const pct = (seg.weightBps / total) * 100;
          return (
            <div
              key={i}
              className="h-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${(seg.weightBps / 100).toFixed(1)}%`}
            />
          );
        })}
      </div>

      {/* Labels */}
      <div className="flex mt-2 gap-4 flex-wrap">
        {allocations.map((seg, i) => {
          const pct = ((seg.weightBps / total) * 100).toFixed(1);
          return (
            <div key={i} className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-mono text-xs text-white/60 truncate">
                {seg.label}
              </span>
              <span className="font-mono text-xs text-white/40">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
