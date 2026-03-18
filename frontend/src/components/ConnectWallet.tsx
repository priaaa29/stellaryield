'use client';

import { useWalletContext } from './Providers';

export default function ConnectWallet() {
  const { isConnected, isConnecting, shortAddress, error, connect, disconnect } =
    useWalletContext();

  if (isConnected && shortAddress) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-vault-900/60 border border-vault-700 rounded-full px-4 py-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-vault-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-vault-500" />
          </span>
          <span className="font-mono text-sm text-vault-300">{shortAddress}</span>
        </div>
        <button
          onClick={disconnect}
          className="text-surface-400 hover:text-surface-200 text-sm transition-colors"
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
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Connecting...
          </>
        ) : (
          'Connect Freighter'
        )}
      </button>
      {error && (
        <p className="text-red-400 text-xs max-w-xs text-right">{error}</p>
      )}
    </div>
  );
}
