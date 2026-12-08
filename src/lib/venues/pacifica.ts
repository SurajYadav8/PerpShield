import { getJson, num } from "../http";
import { distanceToLiquidationPct, riskLevel } from "../risk";
import type { MarketFunding, Position } from "../types";

const API = "https://api.pacifica.fi/api/v1";

interface Envelope<T> {
  success: boolean;
  data: T;
  error: string | null;
}

interface PacPosition {
  id?: string;
  symbol: string;
  side: "bid" | "ask";
  amount: string;
  entry_price: string;
  margin: string;
  funding: string;
  isolated: boolean;
  liquidation_price: string | null;
}

interface PacPrice {
  symbol: string;
  mark: string;
  funding: string;
}

interface PacAccount {
  account_equity: string;
  cross_account_equity: string;
}

interface PacLeader {
  address: string;
  oi_current: string;
  privacy_mode: boolean;
}

async function getPrices(): Promise<Map<string, PacPrice>> {
  const res = await getJson<Envelope<PacPrice[]>>(`${API}/info/prices`);
  return new Map(res.data.map((p) => [p.symbol, p]));
}

export async function fetchPacificaPositions(wallet: string): Promise<Position[]> {
  const res = await getJson<Envelope<PacPosition[] | null>>(`${API}/positions?account=${wallet}`);
  const list = res.data ?? [];
  if (list.length === 0) return [];

  const [prices, account] = await Promise.all([
    getPrices(),
    getJson<Envelope<PacAccount | null>>(`${API}/account?account=${wallet}`).catch(() => null),
  ]);
  const crossEquity = num(account?.data?.cross_account_equity ?? account?.data?.account_equity);

  return list.map((p, i) => {
    const side = p.side === "bid" ? "long" : "short";
    const price = prices.get(p.symbol);
    const sizeBase = num(p.amount);
    const entryPrice = num(p.entry_price);
    const markPrice = num(price?.mark) || entryPrice;
    const sizeUsd = sizeBase * markPrice;
    const liq = num(p.liquidation_price);
    const liquidationPrice = liq > 0 ? liq : null;
    const distanceToLiqPct = distanceToLiquidationPct(side, markPrice, liquidationPrice);
    const margin = num(p.margin);
    // Isolated: position notional / its margin. Cross: notional / shared cross equity.
    const denom = p.isolated ? margin : crossEquity;
    const fundingRate = price ? num(price.funding) * 100 : null;
    return {
      id: `pacifica:${p.id ?? `${p.symbol}-${i}`}`,
      venue: "pacifica",
      market: p.symbol,
      side,
      sizeUsd,
      sizeBase,
      leverage: denom > 0 ? sizeUsd / denom : null,
      marginMode: p.isolated ? "isolated" : "cross",
      entryPrice,
      markPrice,
      liquidationPrice,
      distanceToLiqPct,
      risk: riskLevel(distanceToLiqPct),
      pnlUsd: (markPrice - entryPrice) * sizeBase * (side === "long" ? 1 : -1),
      funding:
        fundingRate === null
          ? null
          : {
              ratePctHourly: fundingRate,
              kind: "funding",
              positionPays: side === "long" ? fundingRate > 0 : fundingRate < 0,
            },
    } satisfies Position;
  });
}

export async function fetchPacificaFunding(symbols: string[]): Promise<MarketFunding[]> {
  const prices = await getPrices();
  return symbols
    .map((s) => prices.get(s))
    .filter((p): p is PacPrice => !!p)
    .map((p) => ({
      venue: "pacifica",
      market: p.symbol,
      markPrice: num(p.mark) || null,
      fundingPctHourly: num(p.funding) * 100,
    }));
}

let sampleCache: { at: number; address: string } | null = null;

/** A public (non-private) Pacifica trader that currently has open positions, for the demo button. */
export async function findLiveSampleTrader(): Promise<string | null> {
  if (sampleCache && Date.now() - sampleCache.at < 5 * 60_000) return sampleCache.address;
  const lb = await getJson<Envelope<PacLeader[]>>(`${API}/leaderboard`);
  const candidates = lb.data
    .filter((l) => !l.privacy_mode && num(l.oi_current) > 0)
    .sort((a, b) => num(b.oi_current) - num(a.oi_current))
    .slice(0, 8);
  for (const c of candidates) {
    const res = await getJson<Envelope<PacPosition[] | null>>(`${API}/positions?account=${c.address}`).catch(() => null);
    const n = res?.data?.length ?? 0;
    if (n >= 2 && n <= 15) {
      sampleCache = { at: Date.now(), address: c.address };
      return c.address;
    }
  }
  return candidates[0]?.address ?? null;
}
