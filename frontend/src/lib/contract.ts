import {
  SorobanRpc,
  TransactionBuilder,
  Contract,
  Networks,
  BASE_FEE,
  nativeToScVal,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';
import { signTransaction } from './wallet';
import { EscrowAgreement, Status } from '@/types';

const RPC_URL = process.env.NEXT_PUBLIC_SOROBAN_RPC_URL!;
const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID!;
const NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK === 'PUBLIC'
    ? Networks.PUBLIC
    : Networks.TESTNET;

function getServer(): SorobanRpc.Server {
  return new SorobanRpc.Server(RPC_URL);
}

function getContract(): Contract {
  return new Contract(CONTRACT_ID);
}

function scValToEscrowAgreement(val: xdr.ScVal): EscrowAgreement {
  const scMap = val.map();
  if (!scMap) throw new Error('Expected map ScVal');
  const entries: Record<string, xdr.ScVal> = {};
  for (const entry of scMap) {
    const key = entry.key().sym().toString();
    entries[key] = entry.val();
  }

  const statusStr = scValToNative(entries['status']) as string;

  return {
    client: scValToNative(entries['client']) as string,
    provider: scValToNative(entries['provider']) as string,
    arbiter: scValToNative(entries['arbiter']) as string,
    token: scValToNative(entries['token']) as string,
    amount: (scValToNative(entries['amount']) as bigint).toString(),
    status: statusStr as Status,
    current_milestone: scValToNative(entries['current_milestone']) as number,
  };
}

export async function getAgreement(publicKey: string): Promise<EscrowAgreement | null> {
  try {
    const server = getServer();
    const contract = getContract();

    const result = await server.simulateTransaction(
      new TransactionBuilder(await server.getAccount(publicKey), {
        fee: BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(contract.call('get_agreement'))
        .setTimeout(30)
        .build()
    );

    if (!('result' in result) || !result.result) return null;

    const val = result.result.retval;
    if (!val) return null;

    const valMap = val.map();
    if (!valMap) return null;

    const inner = valMap
      .find((e) => e.key().sym().toString() === 'val')
      ?.val();

    if (!inner) return null;

    return scValToEscrowAgreement(inner);
  } catch {
    return null;
  }
}

async function buildAndSendTx(
  publicKey: string,
  operation: xdr.Operation
): Promise<string> {
  const server = getServer();
  const sourceAccount = await server.getAccount(publicKey);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build();

  const simulated = await server.simulateTransaction(tx);
  const prepared: any = SorobanRpc.assembleTransaction(tx, simulated);
  const signedXdr = await signTransaction(prepared.toXDR(), NETWORK_PASSPHRASE);
  const signedTx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);

  const sendResponse = await server.sendTransaction(signedTx);

  if (sendResponse.status === 'PENDING' || sendResponse.status === 'DUPLICATE') {
    let result = await server.getTransaction(sendResponse.hash);
    const maxRetries = 30;
    let retries = 0;
    while (result.status === 'NOT_FOUND' && retries < maxRetries) {
      await new Promise((r) => setTimeout(r, 1000));
      result = await server.getTransaction(sendResponse.hash);
      retries++;
    }

    if (result.status === 'SUCCESS') {
      return sendResponse.hash;
    }
    throw new Error(`Transaction failed: ${(result as any).resultXdr ?? 'unknown'}`);
  }

  throw new Error(`Failed to send transaction: ${sendResponse.errorResult}`);
}

export async function deposit(publicKey: string, amount: bigint): Promise<string> {
  const contract = getContract();
  const operation = contract.call('deposit', nativeToScVal(amount, { type: 'i128' }));
  return buildAndSendTx(publicKey, operation);
}

export async function releaseMilestone(publicKey: string): Promise<string> {
  const contract = getContract();
  const operation = contract.call('release_milestone');
  return buildAndSendTx(publicKey, operation);
}

export async function raiseDispute(publicKey: string): Promise<string> {
  const contract = getContract();
  const operation = contract.call(
    'raise_dispute',
    nativeToScVal(publicKey, { type: 'address' })
  );
  return buildAndSendTx(publicKey, operation);
}

export async function resolveDispute(
  publicKey: string,
  allocationToProvider: bigint
): Promise<string> {
  const contract = getContract();
  const operation = contract.call(
    'resolve_dispute',
    nativeToScVal(allocationToProvider, { type: 'i128' })
  );
  return buildAndSendTx(publicKey, operation);
}
