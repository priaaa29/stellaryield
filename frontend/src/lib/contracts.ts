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
