# 0x Solana SwapEvent Example

A TypeScript script that reads a 0x Solana swap transaction and decodes its `SwapEvent`: the amount the swap spent, the amount it received, each DEX swap ("leg") it made, and each transfer it made.

[`src/swap-event.ts`](./src/swap-event.ts) is the part to copy into your app. The comment at the top of the file shows the byte layout of the event.

1. `swapEventsFromLogs`: finds each `Program data:` log line that the settler program wrote and decodes it. A line counts only when the settler is the innermost running program, because any program can log bytes that look like an event.
2. `decodeSwapEvent`: checks the 8-byte discriminator and reads the fields with Solana Kit codecs. It ignores bytes after the last field, because later versions can add fields at the end.
3. `accountAt`: turns an index from the event into an address. Each index points into the settler instruction's own account list, not into the transaction's full account list.

[`src/index.ts`](./src/index.ts) fetches a transaction, decodes its events, and replaces each index with the address and, for token accounts, the mint.

## Run it

Requires Node.js 20.12 or later.

```bash
npm install
cp .env.example .env   # optional: set RPC_URL
npm run index -- <transaction signature>
```

| Variable  | Description                                                                                                       | Default                          |
| --------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `RPC_URL` | Solana RPC HTTP URL. The public endpoint is rate limited and keeps only the first 10,000 bytes of a transaction's logs. | `https://api.mainnet.solana.com` |
| `SETTLER_PROGRAM_ID` | Address of the settler program that wrote the event. | `Sett1erwx2eqT5A8uvu8GBxDFT2W5TNnhirL7hLmb8m` |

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

## Things to check

- **The transaction succeeded.** The settler writes the event before it checks slippage, so a failed transaction can carry one. `succeeded` is `false` in that case.
- **The event can be missing.** RPC nodes keep a limited number of log bytes per transaction (10,000 by default) and drop every line after the limit. The event is the settler's last log line, so a transaction with long logs can lose it.
- **`mint` is `null` for accounts that are not token accounts in the transaction**, such as a wallet that receives native SOL, or a token account that the swap created and closed.
- **`address` is `null` when the index is 255**, which means the index did not fit in one byte, or when another program called the settler. In that case the event's indices refer to an inner instruction, which this script does not look up.
