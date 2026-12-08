import type { RiskLevel, Side } from "./types";

/** Distance-to-liquidation thresholds (in % of mark price). */
export const DANGER_BELOW_PCT = 10;
export const WARNING_BELOW_PCT = 25;

/**
 * Percent the mark price must move against the position to hit liquidation.
 * Returns null when the venue reports no reachable liquidation price.
 */
export function distanceToLiquidationPct(
  side: Side,
  markPrice: number,
  liquidationPrice: number | null,
): number | null {
  if (liquidationPrice === null || !Number.isFinite(liquidationPrice) || liquidationPrice <= 0) {
    return null;
  }
  if (!(markPrice > 0)) return null;
  const raw = side === "long" ? (markPrice - liquidationPrice) / markPrice : (liquidationPrice - markPrice) / markPrice;
  return raw * 100;
}

export function riskLevel(distancePct: number | null): RiskLevel {
  if (distancePct === null) return "safe";
  if (distancePct < DANGER_BELOW_PCT) return "danger";
  if (distancePct < WARNING_BELOW_PCT) return "warning";
  return "safe";
}

const RISK_ORDER: Record<RiskLevel, number> = { danger: 0, warning: 1, safe: 2 };

export function compareByRisk(
  a: { risk: RiskLevel; distanceToLiqPct: number | null },
  b: { risk: RiskLevel; distanceToLiqPct: number | null },
): number {
  if (RISK_ORDER[a.risk] !== RISK_ORDER[b.risk]) return RISK_ORDER[a.risk] - RISK_ORDER[b.risk];
  return (a.distanceToLiqPct ?? Infinity) - (b.distanceToLiqPct ?? Infinity);
}
