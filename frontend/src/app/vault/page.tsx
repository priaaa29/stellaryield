'use client';

import Link from 'next/link';
import { useWalletContext } from '@/components/Providers';
import ConnectWallet from '@/components/ConnectWallet';
import { useVaultState } from '@/hooks/useVaultState';
import { useQuery } from '@tanstack/react-query';
import { getVaultAllocations } from '@/lib/contracts';
import { formatAmount } from '@/lib/stellar';
import { VAULT_CONTRACT_ID } from '@/lib/constants';
import VaultDeposit from '@/components/VaultDeposit';
import VaultWithdraw from '@/components/VaultWithdraw';
import YieldClaimCard from '@/components/YieldClaimCard';
import EventStream from '@/components/EventStream';
import AllocationBar from '@/components/AllocationBar';

const ALLOCATION_COLORS = [
  '#14b8a6',
  '#6366f1',
  '#f59e0b',
  '#22c55e',
  '#ef4444',
  '#8b5cf6',
];

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <line x1="13" y1="2"  x2="13" y2="24" stroke="#14b8a6" strokeWidth="2"   strokeLinecap="round" />
        <line x1="2"  y1="13" x2="24" y2="13" stroke="#14b8a6" strokeWidth="2"   strokeLinecap="round" />
        <line x1="5"  y1="5"  x2="21" y2="21" stroke="#14b8a6" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
        <line x1="21" y1="5"  x2="5"  y2="21" stroke="#14b8a6" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
        <circle cx="13" cy="13" r="2.5" fill="#14b8a6" />
      </svg>
      <span className="font-display text-base font-bold tracking-tight text-surface-50">
        stellar<span className="text-stellar-400">yield</span>
      </span>
    </div>
  );
}

export default function VaultPage() {
  const { publicKey, isConnected } = useWalletContext();
  const { data: vaultState } = useVaultState(publicKey);
  const { data: allocations = [] } = useQuery({
    queryKey: ['vault-allocations'],
    queryFn: getVaultAllocations,
    staleTime: 30_000,
  });

  const totalDeposited = vaultState?.totalDeposited ?? 0n;
  const userDeposit = vaultState?.userDeposit ?? 0n;

  const allocationBarData = allocations.map((alloc, i) => ({
    label: alloc.pairedToken
      ? `${alloc.pairedToken.slice(0, 6)}…`
      : `Pool ${i + 1}`,
    weightBps: alloc.weightBps,
    color: ALLOCATION_COLORS[i % ALLOCATION_COLORS.length],
  }));

  return (
    <div className="min-h-screen flex flex-col">

      {/* Header */}
      <header className="border-b border-surface-800 bg-surface-950/90 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden sm:flex items-center gap-4">
              <Link
                href="/"
                className="font-mono text-xs text-surface-500 hover:text-surface-200 transition-colors uppercase tracking-widest"
              >
                Pool
              </Link>
              <span className="font-mono text-xs text-stellar-400 uppercase tracking-widest border-b border-stellar-400 pb-px">
                Vault
              </span>
            </nav>
          </div>
          <div className="flex items-center gap-5">
            <span className="hidden sm:flex items-center gap-1.5 font-mono text-xs text-surface-600 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-stellar-500 animate-pulse" />
              Testnet
            </span>
            <ConnectWallet />
          </div>
        </div>
      </header>

      <main className="flex-1">

        {/* Hero / Stats Header */}
        <section className="border-b border-surface-800 animate-in">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-stellar-600 uppercase tracking-[0.25em] mb-3">
                  Yield Vault · Multi-Pool Strategy
                </p>
                <h1 className="font-display font-bold text-5xl sm:text-6xl text-surface-50 tracking-tight leading-none">
                  Vault
                </h1>
                <p className="mt-3 text-surface-600 font-mono text-xs tracking-widest">
                  Auto-allocating · YIELD rewards
                </p>
              </div>
              <div className="md:text-right shrink-0 flex gap-6 md:gap-8">
                <div>
                  <p className="font-mono text-xs text-surface-600 uppercase tracking-widest mb-1">
                    Total Deposited
                  </p>
                  <p className="font-mono text-2xl font-bold text-vault-400">
                    {formatAmount(totalDeposited)}
                  </p>
                  <p className="font-mono text-xs text-surface-600">USDC</p>
                </div>
                {isConnected && (
                  <div>
                    <p className="font-mono text-xs text-surface-600 uppercase tracking-widest mb-1">
                      Your Deposit
                    </p>
                    <p className="font-mono text-2xl font-bold text-stellar-400">
                      {formatAmount(userDeposit)}
                    </p>
                    <p className="font-mono text-xs text-surface-600">USDC</p>
                  </div>
                )}
              </div>
            </div>

            {/* Allocation bar */}
            {allocationBarData.length > 0 && (
              <div className="mt-8">
                <p className="font-mono text-xs text-surface-600 uppercase tracking-widest mb-3">
                  Allocation
                </p>
                <AllocationBar allocations={allocationBarData} />
              </div>
            )}
          </div>
        </section>

        {/* Forms */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in"
          style={{ animationDelay: '80ms' }}
        >
          {!isConnected ? (
            <div
              className="border border-surface-800 rounded p-16 text-center"
              style={{ background: 'linear-gradient(135deg, rgba(18,18,30,0.9) 0%, rgba(8,8,15,0.9) 100%)' }}
            >
              <p className="font-mono text-xs text-stellar-700 uppercase tracking-[0.3em] mb-4">
                Wallet Required
              </p>
              <p className="font-display text-2xl font-bold text-surface-200 mb-3">
                Connect to interact
              </p>
              <p className="text-surface-500 text-sm max-w-xs mx-auto leading-relaxed">
                Connect Freighter to deposit to the vault, withdraw, or claim YIELD rewards.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Deposit + Withdraw two-column */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card">
                  <VaultDeposit />
                </div>
                <div className="card">
                  <VaultWithdraw />
                </div>
              </div>

              {/* Yield claim card */}
              <YieldClaimCard />
            </div>
          )}
        </section>

        {/* Event stream */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 animate-in"
          style={{ animationDelay: '160ms' }}
        >
          <EventStream
            contractIds={[VAULT_CONTRACT_ID]}
            title="Vault Events"
          />
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-surface-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <span className="font-display text-xs font-bold text-surface-700 uppercase tracking-widest">
            stellaryield
          </span>
          <span className="font-mono text-xs text-surface-600">
            Built on{' '}
            <a
              href="https://stellar.org/soroban"
              target="_blank"
              rel="noopener noreferrer"
              className="text-stellar-700 hover:text-stellar-400 transition-colors"
            >
              Soroban
            </a>
          </span>
        </div>
      </footer>

    </div>
  );
}
