import { PublicKey } from "@solana/web3.js";
import type { NextRequest } from "next/server";
import { fetchWalletBalances } from "@/lib/rpc";

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")?.trim() ?? "";
  try {
    if (new PublicKey(address).toBase58() !== address) throw new Error();
  } catch {
    return Response.json({ error: "Invalid Solana address" }, { status: 400 });
  }
  try {
    return Response.json(await fetchWalletBalances(address));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "RPC request failed" }, { status: 502 });
  }
}
