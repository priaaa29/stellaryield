'use client';
import { useAllPools } from '../hooks/useAllPools';
import PoolCard from './PoolCard';

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-surface-800 bg-[#0d1526] p-5 animate-pulse">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex -space-x-2">
          <div className="w-9 h-9 rounded-full bg-surface-800" />
          <div className="w-9 h-9 rounded-full bg-surface-800" />
        </div>
        <div className="ml-2 space-y-2">
          <div className="h-3.5 bg-surface-800 rounded w-28" />
          <div className="h-2.5 bg-surface-800 rounded w-16" />
        </div>
      </div>
      <div className="flex justify-between">
        <div className="space-y-1.5">
          <div className="h-2 bg-surface-800 rounded w-8" />
          <div className="h-4 bg-surface-800 rounded w-12" />
        </div>
        <div className="space-y-1.5 items-end flex flex-col">
          <div className="h-2 bg-surface-800 rounded w-12" />
          <div className="h-3 bg-surface-800 rounded w-20" />
        </div>
      </div>
      <div className="mt-4 h-3 bg-surface-800 rounded w-16" />
    </div>
  );
}

export default function MultiPoolDashboard() {
  const { data: pools, isLoading, isError, refetch } = useAllPools();

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-display font-bold text-xl text-surface-100">All Pools</h2>
          <p className="font-mono text-xs text-surface-600 mt-0.5 uppercase tracking-widest">
            Factory-deployed liquidity pools
          </p>
        </div>
        {isError && (
          <button onClick={() => refetch()} className="btn-secondary text-xs">
            Retry
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-surface-800 bg-[#0d1526] p-8 text-center">
          <p className="font-mono text-xs text-red-400">Failed to load pools</p>
        </div>
      ) : !pools || pools.length === 0 ? (
        <div className="rounded-xl border border-surface-800 bg-[#0d1526] p-10 text-center">
          <p className="font-mono text-xs text-surface-600 uppercase tracking-[0.3em] mb-3">
            No Pools Found
          </p>
          <p className="text-surface-500 text-sm">
            No factory-deployed pools are available yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pools.map((pool) => (
            <PoolCard key={pool.poolAddress || pool.index} pool={pool} />
          ))}
        </div>
      )}
    </div>
  );
}
