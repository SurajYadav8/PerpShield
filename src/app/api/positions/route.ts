import { PublicKey } from "@solana/web3.js";
import type { NextRequest } from "next/server";
import { fetchAllPositions } from "@/lib/aggregate";

function isValidAddress(a: string): boolean {
  try {
    return new PublicKey(a).toBase58() === a;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")?.trim() ?? "";
  if (!isValidAddress(address)) {
    return Response.json({ error: "Invalid Solana address" }, { status: 400 });
  }
  return Response.json(await fetchAllPositions(address));
}
