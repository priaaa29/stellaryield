import { rpc } from '@stellar/stellar-sdk';
import { SOROBAN_RPC_URL } from './constants';

export interface PoolEvent {
  type: 'deposit' | 'withdraw' | 'swap' | 'vault_deposit' | 'yield_claim' | 'unknown';
  user: string;
  timestamp: number;
  data: Record<string, unknown>;
  txHash: string;
  contractId: string;
}

export async function pollEvents(
  contractId: string,
  startLedger: number,
  limit: number = 20
): Promise<PoolEvent[]> {
  try {
    const server = new rpc.Server(SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org', {
      allowHttp: false,
    });
    const response = await server.getEvents({
      startLedger,
      filters: [
        {
          type: 'contract',
          contractIds: [contractId],
        },
      ],
      limit,
    });

    return response.events.map(parseEvent);
  } catch {
    return [];
  }
}

export function parseEvent(rawEvent: rpc.Api.EventResponse): PoolEvent {
  const topics = rawEvent.topic || [];
  const firstTopic = topics[0];

  let type: PoolEvent['type'] = 'unknown';
  if (firstTopic) {
    try {
      const topicStr = firstTopic.toString();
      if (topicStr.includes('deposit')) type = 'deposit';
      else if (topicStr.includes('withdraw')) type = 'withdraw';
      else if (topicStr.includes('swap')) type = 'swap';
      else if (topicStr.includes('vault')) type = 'vault_deposit';
      else if (topicStr.includes('yield') || topicStr.includes('claim')) type = 'yield_claim';
    } catch {
      type = 'unknown';
    }
  }

  return {
    type,
    user: rawEvent.id || '',
    timestamp: Date.now(),
    data: { id: rawEvent.id },
    txHash: rawEvent.txHash || '',
    contractId: typeof rawEvent.contractId === 'string' ? rawEvent.contractId : (rawEvent.contractId?.toString() ?? ''),
  };
}
