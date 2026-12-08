import { num } from "./http";

const PUBLIC_RPC = "https://api.mainnet-beta.solana.com";
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SOL_MINT = "So11111111111111111111111111111111111111112";

export function rpcProvider(): "helius" | "public" {
  return process.env.HELIUS_RPC_URL ? "helius" : "public";
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(process.env.HELIUS_RPC_URL || PUBLIC_RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`RPC responded ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message ?? "RPC error");
  return json.result as T;
}

interface ParsedTokenAccounts {
  value: { account: { data: { parsed: { info: { tokenAmount: { uiAmount: number | null } } } } } }[];
}

export interface WalletBalances {
  sol: number;
  usdc: number;
  solPrice: number | null;
  totalUsd: number | null;
  provider: "helius" | "public";
}

export async function fetchWalletBalances(address: string): Promise<WalletBalances> {
  const [lamports, usdcAccounts, solPrice] = await Promise.all([
    rpc<{ value: number }>("getBalance", [address, { commitment: "confirmed" }]),
    rpc<ParsedTokenAccounts>("getTokenAccountsByOwner", [address, { mint: USDC_MINT }, { encoding: "jsonParsed" }]),
    fetch(`https://perps-api.jup.ag/v1/market-stats?mint=${SOL_MINT}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((s: { price: string }) => num(s.price) || null)
      .catch(() => null),
  ]);
  const sol = lamports.value / 1e9;
  const usdc = usdcAccounts.value.reduce((s, a) => s + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0);
  return {
    sol,
    usdc,
    solPrice,
    totalUsd: solPrice === null ? null : sol * solPrice + usdc,
    provider: rpcProvider(),
  };
}
