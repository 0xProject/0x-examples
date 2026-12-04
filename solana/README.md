# 0x Solana Examples

Two TypeScript scripts for the [0x Solana Swap API](https://docs.0x.org/solana/solana-swap-api/introduction), written with [Solana Kit](https://github.com/anza-xyz/kit):

- [Send a swap](#send-a-swap): `npm run send-swap`
- [Decode a SwapEvent](#decode-a-swapevent): `npm run decode-swap-event -- <transaction signature>`

## Setup

Requires Node.js 20.12 or later.

```bash
npm install
cp .env.example .env
```

| Variable             | Used by             | Description                                                                                                                                                                                                  | Default                                       |
| -------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `ZEROEX_API_KEY`     | `send-swap`         | Your API key from the [0x Dashboard](https://dashboard.0x.org).                                                                                                                                               | Required                                      |
| `PRIVATE_KEY`        | `send-swap`         | Base58 private key of the wallet that swaps. It needs at least 0.001 SOL plus fees. Without it, the script simulates the swap for the fee payer of a recent USDC transaction that holds SOL, and never signs. | None                                          |
| `DRY_RUN`            | `send-swap`         | When `true`, the script simulates the transaction but does not send it.                                                                                                                                       | `true`                                        |
| `SETTLER_PROGRAM_ID` | `decode-swap-event` | Address of the settler program that wrote the event.                                                                                                                                                          | `Sett1erwx2eqT5A8uvu8GBxDFT2W5TNnhirL7hLmb8m` |
| `RPC_URL`            | both                | Solana RPC HTTP URL. The public endpoint is rate limited and keeps only the first 10,000 bytes of a transaction's logs; use your own for anything real.                                                       | `https://api.mainnet.solana.com`              |

[`src/env.ts`](./src/env.ts) loads `.env` and reads `RPC_URL` for both scripts.

## Send a swap

`npm run send-swap` swaps 0.001 SOL for USDC. It builds a v1 transaction.

[`src/swap.ts`](./src/swap.ts) is the part to copy into your app. It has one function per step:

1. `getSwapInstructions`: request instructions from `/solana/swap-instructions` with `transaction_version: "v1"`.
2. `toKitInstruction`: convert each instruction to Solana Kit's format.
3. `buildSwapTransaction`: build the v1 message with a priority fee, then simulate it to set the compute unit limit and the loaded accounts data size limit. A v1 transaction that does not set these limits fails.
4. `signAndSend`: sign, send, and confirm.

[`src/send-swap.ts`](./src/send-swap.ts) runs those steps. [`src/demo.ts`](./src/demo.ts) only exists so the script can simulate without your private key.

Example output:

```
Quote: 71979 USDC base units (at least 71619)
Simulation succeeded
Dry run for 2DJ4W26cACLXbf1bpxE5Uau1zLNa6BsUK9mxZd7am47F: set PRIVATE_KEY to swap from your own wallet.
```

## Decode a SwapEvent

`npm run decode-swap-event -- <transaction signature>` reads a 0x Solana swap transaction and decodes its `SwapEvent`: the amount the swap spent, the amount it received, each DEX swap ("leg") it made, and each transfer it made. It needs no API key.

[`src/swap-event.ts`](./src/swap-event.ts) is the part to copy into your app. The comment at the top of the file shows the byte layout of the event.

1. `swapEventsFromLogs`: finds each `Program data:` log line that the settler program wrote and decodes it. A line counts only when the settler is the innermost running program, because any program can log bytes that look like an event.
2. `decodeSwapEvent`: checks the 8-byte discriminator and reads the fields with Solana Kit codecs. It ignores bytes after the last field, because later versions can add fields at the end.
3. `accountAt`: turns an index from the event into an address. Each index points into the settler instruction's own account list, not into the transaction's full account list.

[`src/decode-swap-event.ts`](./src/decode-swap-event.ts) fetches a transaction, decodes its events, and replaces each index with the address and, for token accounts, the mint. For each leg it also fetches the pool account and shows the program that owns it as `dexProgram`: the program of the DEX that the leg swapped on.

Example output for a swap of 0.1 USDC for SOL through one pool:

```json
{
  "succeeded": true,
  "events": [
    {
      "amountSpent": "100000",
      "amountOut": "1494888",
      "legs": [
        {
          "action": 0,
          "pool": "<pool address>",
          "dexProgram": "<program that owns the pool>",
          "input": {
            "index": 8,
            "address": "<taker's USDC token account>",
            "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
          },
          "output": {
            "index": 7,
            "address": "<taker's wSOL token account>",
            "mint": "So11111111111111111111111111111111111111112"
          },
          "inputAmount": "100000",
          "outputAmount": "1494888"
        }
      ],
      "transfers": []
    }
  ]
}
```

Each entry in `transfers` looks like this:

```json
{
  "action": 2,
  "source": { "index": 7, "address": "<taker's wSOL token account>", "mint": "So11111111111111111111111111111111111111112" },
  "recipient": { "index": 12, "address": "<recipient>", "mint": "So11111111111111111111111111111111111111112" },
  "amount": "4484"
}
```

Amounts are in the token's base units, as strings.

### Things to check

- **The transaction succeeded.** The settler writes the event before it checks slippage, so a failed transaction can carry one. `succeeded` is `false` in that case.
- **The event can be missing.** RPC nodes keep a limited number of log bytes per transaction (10,000 by default) and drop every line after the limit. The event is the settler's last log line, so a transaction with long logs can lose it.
- **`mint` is `null` for accounts that are not token accounts in the transaction**, such as a wallet that receives native SOL, or a token account that the swap created and closed.
- **`address` is `null` when the index is 255**, which means the index did not fit in one byte, or when another program called the settler. In that case the event's indices refer to an inner instruction, which this script does not look up. `dexProgram` is then `null` too.
- **`dexProgram` is `null` when the pool account no longer exists.**
