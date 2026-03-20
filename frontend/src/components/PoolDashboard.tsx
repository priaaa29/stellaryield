'use client';

import { usePoolState } from '@/hooks/usePoolState';
import { useWalletContext } from './Providers';
import { formatAmount } from '@/lib/stellar';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL } from '@/lib/constants';

interface StatItemProps {
  label: string;
  value: string;
  subvalue?: string;
  highlight?: boolean;
}

function StatItem({ label, value, subvalue, highlight }: StatItemProps) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4 min-w-0">
      <p className="stat-label">{label}</p>
      <p className={`stat-value ${highlight ? 'text-vault-400' : ''}`}>{value}</p>
      {subvalue && <p className="text-xs font-mono text-surface-600">{subvalue}</p>}
    </div>
  );
}

function SkeletonItem() {
  return (
    <div className="flex flex-col gap-2 px-5 py-4">
      <div className="h-3 skeleton-pulse rounded w-16" />
      <div className="h-5 skeleton-pulse rounded w-24 mt-1" />
    </div>
  );
}

export default function PoolDashboard() {
  const { publicKey } = useWalletContext();
  const { data, isLoading, isError, error, refetch } = usePoolState(publicKey);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-stretch divide-x divide-surface-800 overflow-x-auto">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonItem key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <p className="text-red-400 font-mono text-xs">
          {(error as Error)?.message || 'Failed to load pool data'}
        </p>
        <button onClick={() => refetch()} className="btn-secondary text-xs">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { reserveA, reserveB, totalShares, userShares, price } = data;

  const tvlRaw = reserveA + reserveB;
  const tvl = formatAmount(tvlRaw);
  const priceFormatted = (Number(price) / 1_000_000).toFixed(4);
  const userSharePct =
    totalShares > 0n
      ? ((Number(userShares) / Number(totalShares)) * 100).toFixed(2)
      : '0.00';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

      {/* Desktop: horizontal terminal strip */}
      <div className="hidden sm:flex items-stretch divide-x divide-surface-800 overflow-x-auto">
        <StatItem label="TVL" value={`$${tvl}`} highlight />
        <StatItem
          label={`Reserve ${TOKEN_A_SYMBOL}`}
          value={formatAmount(reserveA)}
          subvalue={TOKEN_A_SYMBOL}
        />
        <StatItem
          label={`Reserve ${TOKEN_B_SYMBOL}`}
          value={formatAmount(reserveB)}
          subvalue={TOKEN_B_SYMBOL}
        />
        <StatItem
          label="Price"
          value={priceFormatted}
          subvalue={`1 ${TOKEN_A_SYMBOL} = ${priceFormatted} ${TOKEN_B_SYMBOL}`}
        />
        <StatItem
          label="Total LP"
          value={formatAmount(totalShares)}
          subvalue="LP shares"
        />
        {publicKey && (
          <>
            <StatItem label="Your Share" value={`${userSharePct}%`} highlight />
            <StatItem
              label="Your LP"
              value={formatAmount(userShares)}
              subvalue="LP"
            />
          </>
        )}
      </div>

      {/* Mobile: 2-col grid */}
      <div className="sm:hidden grid grid-cols-2 divide-x divide-y divide-surface-800">
        <StatItem label="TVL" value={`$${tvl}`} highlight />
        <StatItem
          label="Price"
          value={priceFormatted}
          subvalue={`${TOKEN_A_SYMBOL}/${TOKEN_B_SYMBOL}`}
        />
        <StatItem label={TOKEN_A_SYMBOL} value={formatAmount(reserveA)} />
        <StatItem label={TOKEN_B_SYMBOL} value={formatAmount(reserveB)} />
        {publicKey && (
          <>
            <StatItem label="Your Share" value={`${userSharePct}%`} highlight />
            <StatItem label="Your LP" value={formatAmount(userShares)} subvalue="LP" />
          </>
        )}
      </div>

    </div>
  );
}
