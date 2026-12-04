try {
  process.loadEnvFile();
} catch {
  // No .env file: read the variables from the environment.
}

export const RPC_URL = process.env.RPC_URL ?? "https://api.mainnet.solana.com";
