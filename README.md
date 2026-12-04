# 0x Examples

A collection of 0x API code examples

---

>  **IMPORTANT — READ BEFORE USING 0x EVM APIs**
>
> - **NEVER** set an allowance on the [Settler contract](https://0x.org/docs/introduction/0x-cheat-sheet#0x-settler-contracts).  
>   Doing so may lead to **loss of tokens** or **security risks**.  
>   The Settler contract does **not** require allowances — setting one enables misuse by other parties.
>
> - **ONLY** set allowances on [Permit2](https://0x.org/docs/introduction/0x-cheat-sheet#permit2-contract) or [AllowanceHolder](https://0x.org/docs/introduction/0x-cheat-sheet#allowanceholder-contract) contracts, as indicated by the API response.
>
> - The correct allowance target is returned in `issues.allowance.spender`.

> - The examples in this repo are demos, and are not ready for production use. The code has not been audited and does not account for all error handling. Use at your own risk.

---

## v2 (Latest)

### EVM Swap API

| Example | Description |
|---------|-------------|
| [AllowanceHolder — Next.js](https://github.com/0xProject/0x-examples/tree/main/swap-v2-allowance-holder-next-app) | Next.js app with RainbowKit demonstrating indicative pricing and firm quotes using the AllowanceHolder flow |
| [Permit2 — Next.js](https://github.com/0xProject/0x-examples/tree/main/swap-v2-permit2-next-app) | Next.js app with RainbowKit demonstrating indicative pricing and firm quotes using the Permit2 flow |
| [AllowanceHolder — Headless](https://github.com/0xProject/0x-examples/tree/main/swap-v2-allowance-holder-headless-example) | TypeScript script to get a price, set an AllowanceHolder approval, fetch a firm quote, and execute a swap |
| [AllowanceHolder — QuickNode Headless](https://github.com/0xProject/0x-examples/tree/main/swap-v2-allowance-holder-quicknode-headless-example) | TypeScript script using the QuickNode Marketplace 0x Addon — no separate API key, all calls routed through your QuickNode endpoint |
| [Permit2 — Headless](https://github.com/0xProject/0x-examples/tree/main/swap-v2-permit2-headless-example) | TypeScript script demonstrating Permit2 EIP-712 signing for both native ETH and ERC-20 token swaps |
| [Foundry Integration](https://github.com/0xProject/0x-examples/tree/main/swap-v2-with-foundry) | `SimpleTokenSwap` contract example showing how to call Swap API v2 from a smart contract, built and tested with Foundry |

### EVM Gasless API

| Example | Description |
|---------|-------------|
| [Headless Example](https://github.com/0xProject/0x-examples/blob/main/gasless-v2-headless-example/README.md) | Command-line example |
| [ERC-4337 Smart Account — Headless Example](https://github.com/0xProject/0x-examples/tree/main/gasless-v2-erc4337-smart-account) | Gasless swaps from an ERC-4337 smart wallet (Alchemy Modular Account v2) using EIP-1271 raw signatures |
| [Trading Bot](https://github.com/0xProject/0x-examples/tree/main/gasless-v2-trading-bot) | Simple trading bot script with Gasless API v2 |

### Solana Swap API

| Example | Description |
|---------|-------------|
| [Headless Example](https://github.com/0xProject/0x-examples/tree/main/solana#send-a-swap) | TypeScript script that builds and sends a v1 Solana swap transaction with Solana Kit |
| [SwapEvent Decoding](https://github.com/0xProject/0x-examples/tree/main/solana#decode-a-swapevent) | TypeScript script that decodes the `SwapEvent` log of a swap transaction: amounts, DEX legs and their programs, and transfers |

### Response Signatures

| Example | Description |
|---------|-------------|
| [Signed Responses — Headless](https://github.com/0xProject/0x-examples/tree/main/swap-signed-responses-example) | TypeScript scripts to request and verify RFC 9421 signed responses for EVM Swap API quotes, Solana swap instructions and cross-chain quotes |

### Cross-Chain API

| Example | Description |
|---------|-------------|
| [Headless Example](https://github.com/0xProject/0x-examples/tree/main/cross-chain-headless-example) | TypeScript examples for EVM↔Solana, EVM↔EVM, EVM↔Tron, and EVM↔Bitcoin cross-chain swaps with real-time transaction monitoring |
| [Streaming — Next.js App](https://github.com/0xProject/0x-examples/tree/main/cross-chain-streaming-next-app) | Next.js app with live streaming cross-chain quotes via Server-Sent Events |



### Agent Payments

| Example | Description |
|---------|-------------|
| [x402 — Headless](./x402-headless-example) | TypeScript examples for standard/batch x402 payments, same-chain swaps, and cross-chain quotes, status, sources, and streaming quotes |
| [MPP — Headless](./mpp-headless-example) | TypeScript examples for paying for 0x price and quote requests with MPP on Tempo testnet or mainnet |

## Contribution Guidelines

1. **Fork the Repository:** Start by forking the repository and creating a new branch for your contributions.

2. **Set Up Environment:** Follow the setup guide in the README to ensure your environment matches the development requirements.

3. **Code Standards:** Adhere to the ESLint rules provided in the project

4. **Documentation:** Include or update relevant documentation for new features or changes.

5. **Pull Request:**
- Provide a clear description of the changes and the issue(s) addressed
- Tag at least one maintainer for review
- Include screenshots or logs for UI changes or CLI commands

## Code of Conduct

1. **Be Respectful:** Treat others with respect and kindness in all interactions.

2. **Constructive Feedback:** Provide feedback that is thoughtful, helpful, and actionable.

3. **No Harassment:** Harassment, abusive language, or any form of discrimination will not be tolerated.

4. **Collaborative Environment:** Support an open and welcoming space for contributors from all backgrounds.

## Licenses

Copyright 2025 ZeroEx Labs

Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at [LICENSE](http://www.apache.org/licenses/LICENSE-2.0) for details.

Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.

## Support

### GitHub Issues
For bugs, feature requests, and other inquiries related to this example, please open an issue on the GitHub repository.

### Developer Support
The 0x developer support team is available to quickly answer your technical questions. Contact the [support team](https://0x.org/docs/introduction/community#contact-support) either through the "Intercom messenger" in the bottom right corner throughout the [0x.org](https://0x.org/).
