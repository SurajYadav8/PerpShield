import type { NextRequest } from "next/server";
import type { MarketFunding } from "@/lib/types";
import { fetchJupiterFunding } from "@/lib/venues/jupiter";
import { fetchPacificaFunding } from "@/lib/venues/pacifica";

const DEFAULT_MARKETS = ["SOL", "BTC", "ETH"];

export async function GET(request: NextRequest) {
  const extra = (request.nextUrl.searchParams.get("markets") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z0-9]{1,15}$/.test(s));
  const symbols = [...new Set([...DEFAULT_MARKETS, ...extra])].slice(0, 30);

  const settled = await Promise.allSettled([fetchJupiterFunding(symbols), fetchPacificaFunding(symbols)]);
  const markets: MarketFunding[] = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  return Response.json({ symbols, markets, fetchedAt: Date.now() });
}
