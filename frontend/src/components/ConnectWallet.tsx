'use client';

import { useWalletContext } from './Providers';

export default function ConnectWallet() {
  const { isConnected, isConnecting, shortAddress, error, connect, disconnect } =
    useWalletContext();

  if (isConnected && shortAddress) {
    return (
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5 bg-stellar-950/80 border border-stellar-800/50 rounded px-3 py-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-stellar-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-stellar-500" />
          </span>
          <span className="font-mono text-xs text-stellar-300 tracking-wider">{shortAddress}</span>
        </div>
        <button
          onClick={disconnect}
          className="font-mono text-xs text-surface-500 hover:text-surface-300 transition-colors tracking-widest uppercase"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={connect}
        disabled={isConnecting}
        className="btn-primary flex items-center gap-2"
      >
        {isConnecting ? (
          <>
            <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12" cy="12" r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Connecting
          </>
        ) : (
          'Connect Freighter'
        )}
      </button>
      {error && (
        <p className="text-red-400 font-mono text-xs max-w-xs text-right">{error}</p>
      )}
    </div>
  );
}
