'use client';
import Link from 'next/link';
import { PoolInfo } from '../lib/contracts';

interface PoolCardProps {
  pool: PoolInfo;
}

function TokenAvatar({ symbol }: { symbol: string }) {
  const letter = symbol.slice(0, 2).toUpperCase();
  return (
    <div className="w-9 h-9 rounded-full bg-surface-800 border border-surface-700 flex items-center justify-center">
      <span className="font-mono text-xs font-bold text-stellar-400">{letter}</span>
    </div>
  );
}

function shortAddr(addr: string) {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

export default function PoolCard({ pool }: PoolCardProps) {
  const tokenALabel = shortAddr(pool.tokenA);
  const tokenBLabel = shortAddr(pool.tokenB);
  const feeDisplay = pool.feeBps ? `${(pool.feeBps / 100).toFixed(2)}%` : '—';

  return (
    <Link
      href={`/pool/${pool.poolAddress}`}
      className="group block rounded-xl border border-surface-800 bg-[#0d1526] hover:border-stellar-700 hover:bg-[#0d1a30] transition-all duration-200 p-5"
    >
      {/* Token pair avatars */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex -space-x-2">
          <TokenAvatar symbol={pool.tokenA} />
          <TokenAvatar symbol={pool.tokenB} />
        </div>
        <div className="ml-2">
          <p className="font-display font-semibold text-surface-100 text-sm leading-tight">
            {tokenALabel}
            <span className="text-surface-600 mx-1">/</span>
            {tokenBLabel}
          </p>
          <p className="font-mono text-xs text-surface-600 mt-0.5">Pool #{pool.index}</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] text-surface-600 uppercase tracking-widest mb-0.5">
            Fee
          </p>
          <p className="font-mono text-sm font-bold text-stellar-400">{feeDisplay}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[10px] text-surface-600 uppercase tracking-widest mb-0.5">
            Address
          </p>
          <p className="font-mono text-xs text-surface-500">
            {shortAddr(pool.poolAddress)}
          </p>
        </div>
      </div>

      {/* Hover arrow */}
      <div className="mt-4 flex items-center gap-1 text-stellar-600 group-hover:text-stellar-400 transition-colors">
        <span className="font-mono text-xs">View pool</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="translate-x-0 group-hover:translate-x-0.5 transition-transform"
        >
          <path
            d="M2.5 6h7M6 2.5l3.5 3.5L6 9.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </Link>
  );
}
