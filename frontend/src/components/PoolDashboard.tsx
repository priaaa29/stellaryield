'use client';

import { usePoolState } from '@/hooks/usePoolState';
import { useWalletContext } from './Providers';
import { formatAmount } from '@/lib/stellar';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL } from '@/lib/constants';

interface StatCardProps {
  label: string;
  value: string;
  subvalue?: string;
}

function StatCard({ label, value, subvalue }: StatCardProps) {
  return (
    <div className="card flex flex-col gap-1">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {subvalue && <p className="text-xs text-surface-500 font-mono">{subvalue}</p>}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="card animate-pulse">
      <div className="h-3 bg-surface-700 rounded w-24 mb-2" />
      <div className="h-7 bg-surface-700 rounded w-32" />
    </div>
  );
}

export default function PoolDashboard() {
  const { publicKey } = useWalletContext();
  const { data, isLoading, isError, refetch } = usePoolState(publicKey);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="card flex items-center justify-between">
        <p className="text-red-400 text-sm">Failed to load pool data</p>
        <button onClick={() => refetch()} className="btn-secondary text-sm">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { reserveA, reserveB, totalShares, userShares, price } = data;

  // TVL = sum of reserves (simplified, no oracle price)
  const tvlRaw = reserveA + reserveB;
  const tvl = formatAmount(tvlRaw);
  const priceFormatted = (Number(price) / 1_000_000).toFixed(4);
  const userSharePct =
    totalShares > 0n
      ? ((Number(userShares) / Number(totalShares)) * 100).toFixed(2)
      : '0.00';

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard label="TVL" value={`$${tvl}`} />
      <StatCard
        label={`Reserve ${TOKEN_A_SYMBOL}`}
        value={`${formatAmount(reserveA)}`}
        subvalue={TOKEN_A_SYMBOL}
      />
      <StatCard
        label={`Reserve ${TOKEN_B_SYMBOL}`}
        value={`${formatAmount(reserveB)}`}
        subvalue={TOKEN_B_SYMBOL}
      />
      <StatCard
        label="Price"
        value={`${priceFormatted}`}
        subvalue={`1 ${TOKEN_A_SYMBOL} = ${priceFormatted} ${TOKEN_B_SYMBOL}`}
      />
      <StatCard
        label="Total LP Shares"
        value={formatAmount(totalShares)}
        subvalue="LP"
      />
      {publicKey && (
        <>
          <StatCard label="Your Share" value={`${userSharePct}%`} />
          <StatCard
            label="Your LP Balance"
            value={formatAmount(userShares)}
            subvalue="LP"
          />
        </>
      )}
    </div>
  );
}
