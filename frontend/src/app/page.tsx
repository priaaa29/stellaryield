'use client';

import Link from 'next/link';
import ConnectWallet from '@/components/ConnectWallet';
import PoolDashboard from '@/components/PoolDashboard';
import DepositForm from '@/components/DepositForm';
import WithdrawForm from '@/components/WithdrawForm';
import SwapForm from '@/components/SwapForm';
import MultiPoolDashboard from '@/components/MultiPoolDashboard';
import EventStream from '@/components/EventStream';
import { useWalletContext } from '@/components/Providers';
import { TOKEN_A_SYMBOL, TOKEN_B_SYMBOL, POOL_CONTRACT_ID } from '@/lib/constants';

function Logo() {
  return (
    <div className="flex items-center gap-3">
      {/* Stellar cross — 4 cardinal rays + 4 diagonal rays + center dot */}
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

function DisconnectedPlaceholder() {
  return (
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
        Connect Freighter to deposit liquidity, withdraw, or swap tokens on the{' '}
        {TOKEN_A_SYMBOL}/{TOKEN_B_SYMBOL} pool.
      </p>
    </div>
  );
}

export default function Home() {
  const { isConnected } = useWalletContext();

  return (
    <div className="min-h-screen flex flex-col">

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="border-b border-surface-800 bg-surface-950/90 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden sm:flex items-center gap-4">
              <span className="font-mono text-xs text-stellar-400 uppercase tracking-widest border-b border-stellar-400 pb-px">
                Pool
              </span>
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

        {/* ── Hero Band ───────────────────────────────────── */}
        <section className="border-b border-surface-800 animate-in">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-stellar-600 uppercase tracking-[0.25em] mb-3">
                  Constant Product AMM · Soroban Testnet
                </p>
                <h1 className="font-display font-bold text-5xl sm:text-6xl md:text-7xl text-surface-50 tracking-tight leading-none">
                  {TOKEN_A_SYMBOL}
                  <span className="text-surface-700 mx-3">/</span>
                  {TOKEN_B_SYMBOL}
                </h1>
                <p className="mt-3 text-surface-600 font-mono text-xs tracking-widest">
                  0.3% fee · x · y = k
                </p>
              </div>
              <div className="md:text-right shrink-0">
                <p className="font-mono text-xs text-surface-600 uppercase tracking-widest mb-2">Pool Status</p>
                <div className="flex items-center gap-2 md:justify-end">
                  <span className="w-2 h-2 rounded-full bg-stellar-400 animate-pulse" />
                  <span className="font-mono text-stellar-400 text-sm font-bold tracking-[0.2em] uppercase">Live</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats Strip ─────────────────────────────────── */}
        <section
          className="border-b border-surface-800 animate-in"
          style={{ animationDelay: '80ms' }}
        >
          <PoolDashboard />
        </section>

        {/* ── Forms ───────────────────────────────────────── */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in"
          style={{ animationDelay: '160ms' }}
        >
          {!isConnected ? (
            <DisconnectedPlaceholder />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Deposit + Withdraw — 2 of 5 cols */}
              <div className="lg:col-span-2 space-y-6">
                <div className="card">
                  <DepositForm />
                </div>
                <div className="card">
                  <WithdrawForm />
                </div>
              </div>
              {/* Swap — 3 of 5 cols */}
              <div className="lg:col-span-3 card h-fit">
                <SwapForm />
              </div>
            </div>
          )}
        </section>

        {/* ── All Pools ────────────────────────────────────── */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-surface-800 animate-in"
          style={{ animationDelay: '220ms' }}
        >
          <MultiPoolDashboard />
        </section>

        {/* ── Event Stream ─────────────────────────────────── */}
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 animate-in"
          style={{ animationDelay: '280ms' }}
        >
          <EventStream contractIds={[POOL_CONTRACT_ID]} title="Pool Events" />
        </section>

      </main>

      {/* ── Footer ─────────────────────────────────────────── */}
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
