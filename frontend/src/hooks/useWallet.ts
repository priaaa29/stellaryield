'use client';

import { useState, useEffect, useCallback } from 'react';

interface WalletState {
  publicKey: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

interface UseWalletReturn extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  shortAddress: string | null;
}

export function useWallet(): UseWalletReturn {
  const [state, setState] = useState<WalletState>({
    publicKey: null,
    isConnected: false,
    isConnecting: false,
    error: null,
  });

  // Check if already connected on mount
  useEffect(() => {
    async function checkConnection() {
      try {
        const { isConnected, getPublicKey } = await import('@stellar/freighter-api');
        const connected = await isConnected();
        if (connected) {
          const address = await getPublicKey();
          if (address) {
            setState({
              publicKey: address,
              isConnected: true,
              isConnecting: false,
              error: null,
            });
          }
        }
      } catch {
        // Freighter not installed or not connected — silently ignore
      }
    }
    checkConnection();
  }, []);

  const connect = useCallback(async () => {
    setState((s) => ({ ...s, isConnecting: true, error: null }));
    try {
      const { requestAccess, getPublicKey } = await import('@stellar/freighter-api');
      await requestAccess();
      const address = await getPublicKey();
      if (!address) throw new Error('Could not retrieve address');
      setState({
        publicKey: address,
        isConnected: true,
        isConnecting: false,
        error: null,
      });
    } catch (err: any) {
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: err?.message || 'Failed to connect wallet',
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setState({
      publicKey: null,
      isConnected: false,
      isConnecting: false,
      error: null,
    });
  }, []);

  const shortAddress = state.publicKey
    ? `${state.publicKey.slice(0, 4)}...${state.publicKey.slice(-4)}`
    : null;

  return { ...state, connect, disconnect, shortAddress };
}
