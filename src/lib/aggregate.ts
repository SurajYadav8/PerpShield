import { compareByRisk } from "./risk";
import type { Position, PositionsResponse, VenueId, VenueResult } from "./types";
import { fetchJupiterPositions } from "./venues/jupiter";
import { fetchPacificaPositions } from "./venues/pacifica";

const ADAPTERS: Record<VenueId, (wallet: string) => Promise<Position[]>> = {
  jupiter: fetchJupiterPositions,
  pacifica: fetchPacificaPositions,
};

export async function fetchAllPositions(address: string): Promise<PositionsResponse> {
  const venues: VenueResult[] = await Promise.all(
    (Object.keys(ADAPTERS) as VenueId[]).map(async (venue) => {
      try {
        return { venue, ok: true, positions: await ADAPTERS[venue](address) };
      } catch (e) {
        return { venue, ok: false, error: e instanceof Error ? e.message : String(e), positions: [] };
      }
    }),
  );
  const positions = venues.flatMap((v) => v.positions).sort(compareByRisk);
  return { address, fetchedAt: Date.now(), venues, positions };
}
