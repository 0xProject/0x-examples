/**
 * The settler program writes one SwapEvent per swap instruction, as a
 * `Program data: <base64>` log line. All integers are little-endian.
 *
 *   offset   size   field
 *   ──────   ────   ──────────────────────────────────────────────────────
 *        0      8   discriminator   sha256("settler:event:SwapEvent")[0..8]
 *        8      8   amount_spent    u64, checked against amount_in
 *       16      8   amount_out      u64, checked against min_amount_out
 *       24      1   leg_count       u8
 *       25   20×n   legs            n = leg_count, one per DEX swap
 *        …      1   transfer_count  u8
 *        …   11×m   transfers       m = transfer_count, one per transfer action
 *        …      …   fields that later versions append: ignore them
 *
 *   leg, 20 bytes                                   transfer, 11 bytes
 *   ┌──────────┬──────┬───────┬────────┬───────────┬────────────┐   ┌──────────┬────────┬───────────┬────────┐
 *   │ position │ pool │ input │ output │ input_amt │ output_amt │   │ position │ source │ recipient │ amount │
 *   │    u8    │  u8  │  u8   │   u8   │    u64    │    u64     │   │    u8    │   u8   │    u8     │  u64   │
 *   └──────────┴──────┴───────┴────────┴───────────┴────────────┘   └──────────┴────────┴───────────┴────────┘
 *
 *   position: the index of the action in the instruction's list of actions.
 *   pool, input, output, source, recipient: an index into the settler
 *   instruction's own account list (255 if the index did not fit in a byte).
 */
import {
  getArrayDecoder,
  getBase64Encoder,
  getStructDecoder,
  getU64Decoder,
  getU8Decoder,
} from "@solana/kit";

export const SETTLER_PROGRAM_ID = "Sett1erwx2eqT5A8uvu8GBxDFT2W5TNnhirL7hLmb8m";

const DISCRIMINATOR = [35, 106, 134, 18, 26, 129, 33, 176];
const UNREPRESENTABLE_INDEX = 255;

const legDecoder = getStructDecoder([
  ["position", getU8Decoder()],
  ["poolIndex", getU8Decoder()],
  ["inputIndex", getU8Decoder()],
  ["outputIndex", getU8Decoder()],
  ["inputAmount", getU64Decoder()],
  ["outputAmount", getU64Decoder()],
]);

const transferDecoder = getStructDecoder([
  ["position", getU8Decoder()],
  ["sourceIndex", getU8Decoder()],
  ["recipientIndex", getU8Decoder()],
  ["amount", getU64Decoder()],
]);

// Reads from byte 8, after the discriminator; bytes after the transfers are left unread.
const swapEventDecoder = getStructDecoder([
  ["amountSpent", getU64Decoder()],
  ["amountOut", getU64Decoder()],
  ["legs", getArrayDecoder(legDecoder, { size: getU8Decoder() })],
  ["transfers", getArrayDecoder(transferDecoder, { size: getU8Decoder() })],
]);

export type SwapEvent = ReturnType<typeof swapEventDecoder.decode>;

export function decodeSwapEvent(bytes: Uint8Array): SwapEvent | null {
  const isSwapEvent = DISCRIMINATOR.every((byte, i) => bytes[i] === byte);
  return isSwapEvent ? swapEventDecoder.decode(bytes, DISCRIMINATOR.length) : null;
}

export type SettlerSwapEvent = {
  event: SwapEvent;
  // Counts only top-level settler instructions; null when another program called the settler.
  settlerInstruction: number | null;
};

// Any program can log bytes that look like a SwapEvent, so only lines that the
// settler itself wrote count: the settler must be the innermost running program.
export function swapEventsFromLogs(
  logs: readonly string[],
  settlerProgramId: string = SETTLER_PROGRAM_ID,
): SettlerSwapEvent[] {
  const callStack: string[] = [];
  const events: SettlerSwapEvent[] = [];
  let topLevelSettlerCalls = 0;

  for (const line of logs) {
    const invoke = line.match(/^Program (\w+) invoke \[(\d+)\]$/);
    const exit = line.match(/^Program (\w+) (success|failed)/);

    if (invoke) {
      callStack.push(invoke[1]);
      if (invoke[2] === "1" && invoke[1] === settlerProgramId) topLevelSettlerCalls++;
    } else if (exit && exit[1] === callStack.at(-1)) {
      callStack.pop();
    } else if (line.startsWith("Program data: ") && callStack.at(-1) === settlerProgramId) {
      const base64 = line.slice("Program data: ".length).split(" ")[0];
      const event = decodeSwapEvent(new Uint8Array(getBase64Encoder().encode(base64)));
      if (event) {
        const settlerInstruction = callStack.length === 1 ? topLevelSettlerCalls - 1 : null;
        events.push({ event, settlerInstruction });
      }
    }
  }
  return events;
}

export function accountAt(instructionAccounts: readonly string[], index: number): string | null {
  return index === UNREPRESENTABLE_INDEX ? null : (instructionAccounts[index] ?? null);
}
