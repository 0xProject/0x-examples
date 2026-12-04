import { type Address, createSolanaRpc, signature } from "@solana/kit";
import { RPC_URL } from "./env.js";
import { accountAt, SETTLER_PROGRAM_ID, swapEventsFromLogs } from "./swap-event.js";

const SETTLER = process.env.SETTLER_PROGRAM_ID ?? SETTLER_PROGRAM_ID;
const SIGNATURE = process.argv[2];
if (!SIGNATURE) throw new Error("Usage: npm run decode-swap-event -- <transaction signature>");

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
        dexProgram: null as string | null,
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

// The DEX program owns the pool account. A pool that no longer exists has no owner.
const legs = events.flatMap((event) => event.legs).filter((leg) => leg.pool !== null);
const { value: pools } = await rpc
  .getMultipleAccounts(
    legs.map((leg) => leg.pool as Address),
    { encoding: "base64", dataSlice: { offset: 0, length: 0 } },
  )
  .send();
legs.forEach((leg, i) => (leg.dexProgram = pools[i]?.owner ?? null));

// The settler writes the event before it checks slippage, so a failed transaction can carry one.
const output = { succeeded: transaction.meta.err === null, events };
console.log(
  JSON.stringify(output, (_, value) => (typeof value === "bigint" ? value.toString() : value), 2),
);
