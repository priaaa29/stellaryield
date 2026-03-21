'use client';

import { use } from 'react';
import Link from 'next/link';
import ConnectWallet from '@/components/ConnectWallet';
import DepositForm from '@/components/DepositForm';
import WithdrawForm from '@/components/WithdrawForm';
import SwapForm from '@/components/SwapForm';
import EventStream from '@/components/EventStream';
import { useWalletContext } from '@/components/Providers';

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

function shortAddr(addr: string) {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-6)}`;
}

interface PoolPageProps {
  params: Promise<{ id: string }>;
}

export default function PoolPage({ params }: PoolPageProps) {
  const { id } = use(params);
  const { isConnected } = useWalletContext();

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
                Home
              </Link>
              <Link
                href="/vault"
                className="font-mono text-xs text-surface-500 hover:text-surface-200 transition-colors uppercase tracking-widest"
              >
                Vault
              </Link>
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

        {/* Hero */}
        <section className="border-b border-surface-800 animate-in">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
            {/* Back link */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-surface-500 hover:text-stellar-400 transition-colors mb-6 uppercase tracking-widest"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path
                  d="M9.5 6h-7M5 2.5L1.5 6 5 9.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              All Pools
            </Link>

            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-stellar-600 uppercase tracking-[0.25em] mb-3">
                  Liquidity Pool · Soroban Testnet
                </p>
                <h1 className="font-display font-bold text-4xl sm:text-5xl text-surface-50 tracking-tight leading-none">
                  Pool Detail
                </h1>
                <p className="mt-3 text-surface-600 font-mono text-xs tracking-widest break-all">
                  {id}
                </p>
              </div>
              <div className="shrink-0">
                <p className="font-mono text-xs text-surface-600 uppercase tracking-widest mb-2 md:text-right">
                  Contract
                </p>
                <p className="font-mono text-sm text-stellar-400 font-bold">
                  {shortAddr(id)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Info banner */}
        <section
          className="border-b border-surface-800 animate-in"
          style={{ animationDelay: '60ms' }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="rounded-lg bg-surface-800/50 border border-surface-700 px-4 py-3 flex items-center gap-3">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-stellar-400 shrink-0">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
                <path d="M8 7v4M8 5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <p className="font-mono text-xs text-surface-400">
                Showing the default pool forms below. The forms currently target the primary pool
                contract. For multi-pool routing, deploy the factory and configure{' '}
                <code className="text-stellar-400">NEXT_PUBLIC_FACTORY_CONTRACT_ID</code>.
              </p>
            </div>
          </div>
        </section>

        {/* Forms */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in"
          style={{ animationDelay: '120ms' }}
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
                Connect Freighter to deposit liquidity, withdraw, or swap tokens on this pool.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="card">
                  <DepositForm />
                </div>
                <div className="card">
                  <WithdrawForm />
                </div>
              </div>
              <div className="lg:col-span-3 card h-fit">
                <SwapForm />
              </div>
            </div>
          )}
        </section>

        {/* Events */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 animate-in"
          style={{ animationDelay: '200ms' }}
        >
          <EventStream contractIds={[id]} title="Pool Events" />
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
