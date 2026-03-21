import { xdr, nativeToScVal, scValToNative, Address } from '@stellar/stellar-sdk';
import {
  callContract,
  queryContract,
  scValToBigInt,
} from './stellar';
import {
  POOL_CONTRACT_ID,
  TOKEN_A_CONTRACT_ID,
  TOKEN_B_CONTRACT_ID,
  FACTORY_CONTRACT_ID,
  VAULT_CONTRACT_ID,
  YIELD_TOKEN_CONTRACT_ID,
} from './constants';

export interface PoolState {
  reserveA: bigint;
  reserveB: bigint;
  totalShares: bigint;
  userShares: bigint;
  price: bigint;
}

export interface TxResult {
  hash: string;
  status: string;
}

function addressScVal(addr: string): xdr.ScVal {
  return nativeToScVal(addr, { type: 'address' });
}

function i128ScVal(val: bigint): xdr.ScVal {
  return nativeToScVal(val, { type: 'i128' });
}

function boolScVal(val: boolean): xdr.ScVal {
  return nativeToScVal(val, { type: 'bool' });
}

export async function getPoolState(userAddress?: string): Promise<PoolState> {
  const [reservesResult, totalSharesResult, priceResult] = await Promise.all([
    queryContract(POOL_CONTRACT_ID, 'get_reserves'),
    queryContract(POOL_CONTRACT_ID, 'get_total_shares'),
    queryContract(POOL_CONTRACT_ID, 'get_price'),
  ]);

  let userShares = 0n;
  if (userAddress) {
    const userSharesResult = await queryContract(POOL_CONTRACT_ID, 'get_user_shares', [
      addressScVal(userAddress),
    ]);
    if (userSharesResult) {
      userShares = scValToBigInt(userSharesResult);
    }
  }

  let reserveA = 0n;
  let reserveB = 0n;
  if (reservesResult) {
    const tuple = scValToNative(reservesResult) as [bigint, bigint];
    reserveA = BigInt(tuple[0]);
    reserveB = BigInt(tuple[1]);
  }

  const totalShares = totalSharesResult ? scValToBigInt(totalSharesResult) : 0n;
  const price = priceResult ? scValToBigInt(priceResult) : 0n;

  return { reserveA, reserveB, totalShares, userShares, price };
}

export async function getSwapQuote(sellA: boolean, amountIn: bigint): Promise<bigint> {
  if (amountIn <= 0n) return 0n;
  const result = await queryContract(POOL_CONTRACT_ID, 'quote_swap', [
    boolScVal(sellA),
    i128ScVal(amountIn),
  ]);
  return result ? scValToBigInt(result) : 0n;
}

export async function getTokenBalance(tokenId: string, address: string): Promise<bigint> {
  const result = await queryContract(tokenId, 'balance', [
    addressScVal(address),
  ]);
  return result ? scValToBigInt(result) : 0n;
}

export async function deposit(
  publicKey: string,
  amountA: bigint,
  amountB: bigint
): Promise<TxResult> {
  const result = await callContract(publicKey, POOL_CONTRACT_ID, 'deposit', [
    addressScVal(publicKey),
    i128ScVal(amountA),
    i128ScVal(amountB),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

export async function withdraw(
  publicKey: string,
  shares: bigint
): Promise<TxResult> {
  const result = await callContract(publicKey, POOL_CONTRACT_ID, 'withdraw', [
    addressScVal(publicKey),
    i128ScVal(shares),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

export async function swap(
  publicKey: string,
  sellA: boolean,
  amountIn: bigint,
  minOut: bigint
): Promise<TxResult> {
  const result = await callContract(publicKey, POOL_CONTRACT_ID, 'swap', [
    addressScVal(publicKey),
    boolScVal(sellA),
    i128ScVal(amountIn),
    i128ScVal(minOut),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

// ── Factory functions ────────────────────────────────────────────────────────

export interface PoolInfo {
  poolAddress: string;
  lpToken: string;
  tokenA: string;
  tokenB: string;
  feeBps: number;
  index: number;
}

export async function getAllPools(): Promise<PoolInfo[]> {
  if (FACTORY_CONTRACT_ID === 'placeholder') return [];
  try {
    const result = await queryContract(FACTORY_CONTRACT_ID, 'get_all_pools');
    if (!result) return [];
    const native = scValToNative(result);
    if (!Array.isArray(native)) return [];
    return native.map((item: any, idx: number): PoolInfo => ({
      poolAddress: item.pool_address ?? item[0] ?? '',
      lpToken: item.lp_token ?? item[1] ?? '',
      tokenA: item.token_a ?? item[2] ?? '',
      tokenB: item.token_b ?? item[3] ?? '',
      feeBps: Number(item.fee_bps ?? item[4] ?? 30),
      index: idx,
    }));
  } catch {
    return [];
  }
}

// ── Vault functions ──────────────────────────────────────────────────────────

export interface VaultState {
  totalDeposited: bigint;
  userDeposit: bigint;
  pendingYield: bigint;
}

export interface AllocationEntry {
  pairedToken: string;
  weightBps: number;
}

export async function getVaultState(userAddress?: string): Promise<VaultState> {
  if (VAULT_CONTRACT_ID === 'placeholder') {
    return { totalDeposited: 0n, userDeposit: 0n, pendingYield: 0n };
  }
  try {
    const [totalResult, userResult, yieldResult] = await Promise.all([
      queryContract(VAULT_CONTRACT_ID, 'get_total_deposited'),
      userAddress
        ? queryContract(VAULT_CONTRACT_ID, 'get_user_deposit', [addressScVal(userAddress)])
        : Promise.resolve(undefined),
      userAddress
        ? queryContract(VAULT_CONTRACT_ID, 'get_pending_yield', [addressScVal(userAddress)])
        : Promise.resolve(undefined),
    ]);

    return {
      totalDeposited: totalResult ? scValToBigInt(totalResult) : 0n,
      userDeposit: userResult ? scValToBigInt(userResult) : 0n,
      pendingYield: yieldResult ? scValToBigInt(yieldResult) : 0n,
    };
  } catch {
    return { totalDeposited: 0n, userDeposit: 0n, pendingYield: 0n };
  }
}

export async function getVaultAllocations(): Promise<AllocationEntry[]> {
  if (VAULT_CONTRACT_ID === 'placeholder') return [];
  try {
    const result = await queryContract(VAULT_CONTRACT_ID, 'get_allocations');
    if (!result) return [];
    const native = scValToNative(result);
    if (!Array.isArray(native)) return [];
    return native.map((item: any): AllocationEntry => ({
      pairedToken: item.paired_token ?? item[0] ?? '',
      weightBps: Number(item.weight_bps ?? item[1] ?? 0),
    }));
  } catch {
    return [];
  }
}

export async function vaultDeposit(publicKey: string, amount: bigint): Promise<TxResult> {
  if (VAULT_CONTRACT_ID === 'placeholder') throw new Error('Vault contract not deployed yet');
  const result = await callContract(publicKey, VAULT_CONTRACT_ID, 'deposit', [
    addressScVal(publicKey),
    i128ScVal(amount),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

export async function vaultWithdraw(publicKey: string, amount: bigint): Promise<TxResult> {
  if (VAULT_CONTRACT_ID === 'placeholder') throw new Error('Vault contract not deployed yet');
  const result = await callContract(publicKey, VAULT_CONTRACT_ID, 'withdraw', [
    addressScVal(publicKey),
    i128ScVal(amount),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

export async function vaultClaimYield(publicKey: string): Promise<TxResult> {
  if (VAULT_CONTRACT_ID === 'placeholder') throw new Error('Vault contract not deployed yet');
  const result = await callContract(publicKey, VAULT_CONTRACT_ID, 'claim_yield', [
    addressScVal(publicKey),
  ]);
  return { hash: (result as any).hash || '', status: result.status };
}

// ── Yield token functions ────────────────────────────────────────────────────

export async function getYieldBalance(address: string): Promise<bigint> {
  if (YIELD_TOKEN_CONTRACT_ID === 'placeholder') return 0n;
  try {
    const result = await queryContract(YIELD_TOKEN_CONTRACT_ID, 'balance', [
      addressScVal(address),
    ]);
    return result ? scValToBigInt(result) : 0n;
  } catch {
    return 0n;
  }
}
