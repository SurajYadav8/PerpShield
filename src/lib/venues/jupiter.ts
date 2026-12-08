import { getJson, num } from "../http";
import { distanceToLiquidationPct, riskLevel } from "../risk";
import type { MarketFunding, Position, Side } from "../types";

const API = "https://perps-api.jup.ag/v1";

interface JupPosition {
  positionPubkey: string;
  marketMint: string;
  side: Side;
  size: string;
  entryPrice: string;
  markPrice: string;
  liquidationPrice: string;
  leverage: string;
  pnlAfterFeesUsd: string;
}

interface JupPoolInfo {
  longBorrowRatePercent: string;
  shortBorrowRatePercent: string;
}

interface JupCustody {
  symbol: string;
  mint: string;
}

const STABLE_SYMBOLS = new Set(["USDC", "USDT"]);

let marketCache: { at: number; mints: Map<string, string> } | null = null;

/** mint -> market symbol, derived from the JLP pool custodies. */
async function getMarkets(): Promise<Map<string, string>> {
  if (marketCache && Date.now() - marketCache.at < 60 * 60_000) return marketCache.mints;
  const info = await getJson<{ custodies: JupCustody[] }>(`${API}/jlp-info`);
  const mints = new Map<string, string>();
  for (const c of info.custodies) {
    if (STABLE_SYMBOLS.has(c.symbol)) continue;
    mints.set(c.mint, c.symbol === "WBTC" ? "BTC" : c.symbol);
  }
  marketCache = { at: Date.now(), mints };
  return mints;
}

async function getPoolInfo(mint: string): Promise<JupPoolInfo | null> {
  try {
    return await getJson<JupPoolInfo>(`${API}/pool-info?mint=${mint}`);
  } catch {
    return null;
  }
}

async function getMarkPrice(mint: string): Promise<number | null> {
  try {
    const s = await getJson<{ price: string }>(`${API}/market-stats?mint=${mint}`);
    return num(s.price) || null;
  } catch {
    return null;
  }
}

export async function fetchJupiterPositions(wallet: string): Promise<Position[]> {
  const [res, markets] = await Promise.all([
    getJson<{ dataList: JupPosition[] }>(`${API}/positions?walletAddress=${wallet}`),
    getMarkets(),
  ]);
  const list = res.dataList ?? [];
  const mints = [...new Set(list.map((p) => p.marketMint))];
  const pools = new Map(await Promise.all(mints.map(async (m) => [m, await getPoolInfo(m)] as const)));

  return list.map((p) => {
    const markPrice = num(p.markPrice);
    const entryPrice = num(p.entryPrice);
    const liq = num(p.liquidationPrice);
    const liquidationPrice = liq > 0 ? liq : null;
    const distanceToLiqPct = distanceToLiquidationPct(p.side, markPrice, liquidationPrice);
    const sizeUsd = num(p.size);
    const pool = pools.get(p.marketMint);
    const borrow = pool ? num(p.side === "long" ? pool.longBorrowRatePercent : pool.shortBorrowRatePercent) : null;
    return {
      id: `jupiter:${p.positionPubkey}`,
      venue: "jupiter",
      market: markets.get(p.marketMint) ?? p.marketMint.slice(0, 4),
      side: p.side,
      sizeUsd,
      sizeBase: entryPrice > 0 ? sizeUsd / entryPrice : 0,
      leverage: num(p.leverage) || null,
      marginMode: "isolated",
      entryPrice,
      markPrice,
      liquidationPrice,
      distanceToLiqPct,
      risk: riskLevel(distanceToLiqPct),
      pnlUsd: num(p.pnlAfterFeesUsd),
      funding: borrow === null ? null : { ratePctHourly: borrow, kind: "borrow", positionPays: true },
    } satisfies Position;
  });
}

export async function fetchJupiterFunding(symbols: string[]): Promise<MarketFunding[]> {
  const markets = await getMarkets();
  const wanted = [...markets.entries()].filter(([, sym]) => symbols.includes(sym));
  return Promise.all(
    wanted.map(async ([mint, market]) => {
      const [pool, markPrice] = await Promise.all([getPoolInfo(mint), getMarkPrice(mint)]);
      return {
        venue: "jupiter",
        market,
        markPrice,
        longBorrowPctHourly: pool ? num(pool.longBorrowRatePercent) : undefined,
        shortBorrowPctHourly: pool ? num(pool.shortBorrowRatePercent) : undefined,
      } satisfies MarketFunding;
    }),
  );
}
