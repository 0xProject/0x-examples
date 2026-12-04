import { createSolanaRpc, signature } from "@solana/kit";
import { accountAt, SETTLER_PROGRAM_ID, swapEventsFromLogs } from "./swap-event.js";

try {
  process.loadEnvFile();
} catch {
  // No .env file: read the variables from the environment.
}

const RPC_URL = process.env.RPC_URL ?? "https://api.mainnet.solana.com";
const SETTLER = process.env.SETTLER_PROGRAM_ID ?? SETTLER_PROGRAM_ID;
const SIGNATURE = process.argv[2];
if (!SIGNATURE) throw new Error("Usage: npm run index -- <transaction signature>");

const rpc = createSolanaRpc(RPC_URL);
const transaction = await rpc
  .getTransaction(signature(SIGNATURE), { encoding: "json", maxSupportedTransactionVersion: 1 })
  .send();
if (!transaction?.meta) throw new Error("Transaction not found");

const { message } = transaction.transaction;
const keys: string[] = [
  ...message.accountKeys,
  ...(transaction.meta.loadedAddresses?.writable ?? []),
  ...(transaction.meta.loadedAddresses?.readonly ?? []),
];

// Accounts that are not token accounts here, such as a wallet receiving native SOL, have no entry.
const mintOf = new Map<string, string>();
for (const balance of [
  ...(transaction.meta.preTokenBalances ?? []),
  ...(transaction.meta.postTokenBalances ?? []),
]) {
  mintOf.set(keys[balance.accountIndex], balance.mint);
}

const settlerInstructions = message.instructions.filter(
  (instruction) => keys[instruction.programIdIndex] === SETTLER,
);

const events = swapEventsFromLogs(transaction.meta.logMessages ?? [], SETTLER).map(
  ({ event, settlerInstruction }) => {
    const instructionAccounts =
      settlerInstruction === null
        ? []
        : settlerInstructions[settlerInstruction].accounts.map((index) => keys[Number(index)]);
    const account = (index: number) => {
      const address = accountAt(instructionAccounts, index);
      return { index, address, mint: address && (mintOf.get(address) ?? null) };
    };

    return {
      amountSpent: event.amountSpent,
      amountOut: event.amountOut,
      legs: event.legs.map((leg) => ({
        action: leg.position,
        pool: account(leg.poolIndex).address,
        input: account(leg.inputIndex),
        output: account(leg.outputIndex),
        inputAmount: leg.inputAmount,
        outputAmount: leg.outputAmount,
      })),
      transfers: event.transfers.map((transfer) => ({
        action: transfer.position,
        source: account(transfer.sourceIndex),
        recipient: account(transfer.recipientIndex),
        amount: transfer.amount,
      })),
    };
  },
);

// The settler writes the event before it checks slippage, so a failed transaction can carry one.
const output = { succeeded: transaction.meta.err === null, events };
console.log(
  JSON.stringify(output, (_, value) => (typeof value === "bigint" ? value.toString() : value), 2),
);
