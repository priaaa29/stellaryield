import {
  SorobanRpc,
  TransactionBuilder,
  BASE_FEE,
  xdr,
  Contract,
  Account,
  Keypair,
  scValToNative,
} from '@stellar/stellar-sdk';
import { SOROBAN_RPC_URL, NETWORK_PASSPHRASE } from './constants';

export const server = new SorobanRpc.Server(SOROBAN_RPC_URL, {
  allowHttp: false,
});

export async function callContract(
  publicKey: string,
  contractId: string,
  method: string,
  args: xdr.ScVal[]
): Promise<SorobanRpc.Api.GetTransactionResponse> {
  const { signTransaction } = await import('@stellar/freighter-api');

  const account = await server.getAccount(publicKey);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const simulated = await server.simulateTransaction(tx);

  if (SorobanRpc.Api.isSimulationError(simulated)) {
    throw new Error(`Simulation failed: ${simulated.error}`);
  }

  const prepared = SorobanRpc.assembleTransaction(tx, simulated).build();

  const signedXdr = await signTransaction(prepared.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  const signedTx = TransactionBuilder.fromXDR(
    signedXdr,
    NETWORK_PASSPHRASE
  );

  const sendResult = await server.sendTransaction(signedTx);

  if (sendResult.status === 'ERROR') {
    throw new Error(`Transaction failed: ${sendResult.errorResult?.toXDR('base64')}`);
  }

  const txHash = sendResult.hash;
  let txResult: SorobanRpc.Api.GetTransactionResponse;

  // Poll until confirmed
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    txResult = await server.getTransaction(txHash);
    if (txResult.status !== 'NOT_FOUND') {
      if (txResult.status === 'FAILED') {
        throw new Error('Transaction failed on-chain');
      }
      return txResult;
    }
  }

  throw new Error('Transaction timed out');
}

export async function queryContract(
  contractId: string,
  method: string,
  args: xdr.ScVal[] = []
): Promise<xdr.ScVal | undefined> {
  // Use a random keypair as a dummy source — simulation doesn't require an on-chain account
  const dummyAccount = new Account(Keypair.random().publicKey(), '0');

  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(dummyAccount, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const simulated = await server.simulateTransaction(tx);

  if (SorobanRpc.Api.isSimulationError(simulated)) {
    throw new Error(`Query failed: ${simulated.error}`);
  }

  if (!SorobanRpc.Api.isSimulationSuccess(simulated)) {
    return undefined;
  }

  return simulated.result?.retval;
}

export function formatAmount(amount: bigint, decimals: number = 7): string {
  const scale = BigInt(10 ** decimals);
  const whole = amount / scale;
  const frac = amount % scale;
  const fracStr = frac.toString().padStart(decimals, '0').replace(/0+$/, '');
  return fracStr ? `${whole}.${fracStr}` : `${whole}`;
}

export function parseAmount(input: string): bigint {
  if (!input || input === '') return 0n;
  const [wholePart, fracPart = ''] = input.split('.');
  const truncated = fracPart.slice(0, 7).padEnd(7, '0');
  return BigInt(wholePart) * BigInt(10 ** 7) + BigInt(truncated);
}

export function scValToBigInt(val: xdr.ScVal): bigint {
  const native = scValToNative(val);
  if (typeof native === 'bigint') return native;
  if (typeof native === 'number') return BigInt(native);
  return 0n;
}

