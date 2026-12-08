export type VenueId = "jupiter" | "pacifica";

export type Side = "long" | "short";

export type RiskLevel = "safe" | "warning" | "danger";

export interface FundingInfo {
  /** Hourly rate in percent, signed from the venue's perspective (positive = longs pay). */
  ratePctHourly: number;
  /** "funding" for orderbook venues, "borrow" for pool-based venues (always paid by the position). */
  kind: "funding" | "borrow";
  /** True if this specific position is paying (vs receiving). */
  positionPays: boolean;
}

export interface Position {
  id: string;
  venue: VenueId;
  market: string;
  side: Side;
  sizeUsd: number;
  sizeBase: number;
  leverage: number | null;
  marginMode: "isolated" | "cross";
  entryPrice: number;
  markPrice: number;
  liquidationPrice: number | null;
  distanceToLiqPct: number | null;
  risk: RiskLevel;
  pnlUsd: number | null;
  funding: FundingInfo | null;
}

export interface VenueResult {
  venue: VenueId;
  ok: boolean;
  error?: string;
  positions: Position[];
}

export interface PositionsResponse {
  address: string;
  fetchedAt: number;
  venues: VenueResult[];
  positions: Position[];
}

export interface MarketFunding {
  venue: VenueId;
  market: string;
  markPrice: number | null;
  /** For pacifica: signed funding %/h. For jupiter: long & short borrow %/h. */
  fundingPctHourly?: number;
  longBorrowPctHourly?: number;
  shortBorrowPctHourly?: number;
}

export const VENUE_LABEL: Record<VenueId, string> = {
  jupiter: "Jupiter Perps",
  pacifica: "Pacifica",
};
