import { findLiveSampleTrader } from "@/lib/venues/pacifica";

export async function GET() {
  try {
    const address = await findLiveSampleTrader();
    if (!address) return Response.json({ error: "No live sample trader found" }, { status: 404 });
    return Response.json({ address });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Lookup failed" }, { status: 502 });
  }
}
