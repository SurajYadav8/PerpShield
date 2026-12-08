import { fmtCompactUsd, fmtPct, fmtUsd } from "@/lib/format";
import type { Position } from "@/lib/types";
import { RiskBadge } from "./RiskBadge";

export function SummaryCards({ positions }: { positions: Position[] }) {
  const notional = positions.reduce((s, p) => s + p.sizeUsd, 0);
  const pnl = positions.reduce((s, p) => s + (p.pnlUsd ?? 0), 0);
  const counts = { danger: 0, warning: 0, safe: 0 };
  for (const p of positions) counts[p.risk]++;
  const closest = positions.find((p) => p.distanceToLiqPct !== null);
  const overall = counts.danger ? "danger" : counts.warning ? "warning" : "safe";

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Card label="Overall risk">
        <RiskBadge level={overall} />
        <p className="mt-2 text-xs text-zinc-500">
          {counts.danger} danger · {counts.warning} warning · {counts.safe} safe
        </p>
      </Card>
      <Card label="Closest to liquidation">
        {closest ? (
          <>
            <p className="text-xl font-semibold">{fmtPct(closest.distanceToLiqPct)}</p>
            <p className="text-xs text-zinc-500">
              {closest.market} {closest.side} · {closest.venue === "jupiter" ? "Jupiter" : "Pacifica"}
            </p>
          </>
        ) : (
          <p className="text-xl font-semibold text-zinc-500">—</p>
        )}
      </Card>
      <Card label="Open notional">
        <p className="text-xl font-semibold">{fmtCompactUsd(notional)}</p>
        <p className="text-xs text-zinc-500">{positions.length} positions</p>
      </Card>
      <Card label="Unrealized PnL">
        <p className={`text-xl font-semibold ${pnl >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{fmtUsd(pnl, true)}</p>
        <p className="text-xs text-zinc-500">mark-to-market</p>
      </Card>
    </div>
  );
}

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 tabular-nums">
      <p className="mb-2 text-xs uppercase tracking-wide text-zinc-400">{label}</p>
      {children}
    </div>
  );
}
