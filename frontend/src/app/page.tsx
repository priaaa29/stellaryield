'use client';

import ConnectWallet from '@/components/ConnectWallet';
import PoolDashboard from '@/components/PoolDashboard';
import DepositForm from '@/components/DepositForm';
import WithdrawForm from '@/components/WithdrawForm';
import SwapForm from '@/components/SwapForm';
import { useWalletContext } from '@/components/Providers';

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-lg bg-stellar-600 flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      </div>
      <span className="text-xl font-bold text-white tracking-tight">
        Stellar<span className="text-stellar-400">Yield</span>
      </span>
    </div>
  );
}

function DisconnectedPlaceholder() {
  return (
    <div className="card flex flex-col items-center justify-center py-16 text-center space-y-3">
      <div className="w-16 h-16 rounded-full bg-surface-800 flex items-center justify-center mb-2">
        <svg className="w-8 h-8 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a5 5 0 00-10 0v2M5 12h14l1 9H4l1-9z" />
        </svg>
      </div>
      <p className="text-surface-300 font-medium">Connect your wallet to get started</p>
      <p className="text-surface-500 text-sm max-w-sm">
        Connect Freighter to deposit liquidity, withdraw, or swap tokens on the StellarYield pool.
      </p>
    </div>
  );
}

export default function Home() {
  const { isConnected } = useWalletContext();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-surface-800 bg-surface-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <ConnectWallet />
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Pool stats */}
        <section>
          <h2 className="text-sm font-medium text-surface-400 uppercase tracking-wider mb-4">
            Pool Overview
          </h2>
          <PoolDashboard />
        </section>

        {/* Forms */}
        {!isConnected ? (
          <DisconnectedPlaceholder />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left column: Deposit + Withdraw */}
            <div className="space-y-6">
              <div className="card">
                <DepositForm />
              </div>
              <div className="card">
                <WithdrawForm />
              </div>
            </div>

            {/* Right column: Swap */}
            <div className="card h-fit">
              <SwapForm />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-800 py-6 text-center text-surface-500 text-sm">
        StellarYield — Built on{' '}
        <a
          href="https://stellar.org/soroban"
          target="_blank"
          rel="noopener noreferrer"
          className="text-stellar-400 hover:text-stellar-300"
        >
          Soroban
        </a>
      </footer>
    </div>
  );
}
