import { fmtNum, fmtPct, fmtPrice, fmtUsd } from "@/lib/format";
import { DANGER_BELOW_PCT, WARNING_BELOW_PCT } from "@/lib/risk";
import { VENUE_LABEL, type FundingInfo, type Position } from "@/lib/types";
import { RiskBadge } from "./RiskBadge";

function SideTag({ side }: { side: Position["side"] }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        side === "long" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
      }`}
    >
      {side}
    </span>
  );
}

function VenueTag({ venue }: { venue: Position["venue"] }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
        venue === "jupiter" ? "bg-lime-400/10 text-lime-300" : "bg-sky-400/10 text-sky-300"
      }`}
    >
      {VENUE_LABEL[venue]}
    </span>
  );
}

function Funding({ f }: { f: FundingInfo | null }) {
  if (!f) return <span className="text-zinc-500">—</span>;
  return (
    <span className={f.positionPays ? "text-rose-300" : "text-emerald-300"} title={f.kind === "borrow" ? "Hourly borrow fee (always paid)" : "Hourly funding rate"}>
      {f.positionPays ? "pay " : "earn "}
      {Math.abs(f.ratePctHourly).toFixed(4)}%/h
      <span className="ml-1 text-[10px] uppercase text-zinc-500">{f.kind}</span>
    </span>
  );
}

function LiqBar({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs text-zinc-500">No liq. risk</span>;
  const width = Math.max(4, Math.min(100, (pct / 50) * 100));
  const color = pct < DANGER_BELOW_PCT ? "bg-rose-400" : pct < WARNING_BELOW_PCT ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full ${color}`} style={{ width: `${width}%` }} />
      </div>
      <span className="tabular-nums">{fmtPct(pct)}</span>
    </div>
  );
}

function Leverage({ p }: { p: Position }) {
  if (p.leverage === null) return <span className="text-zinc-500">—</span>;
  return (
    <span title={p.marginMode === "cross" ? "Cross margin: notional ÷ account equity" : "Isolated margin"}>
      {p.leverage.toFixed(2)}x
      <span className="ml-1 text-[10px] uppercase text-zinc-500">{p.marginMode}</span>
    </span>
  );
}

const rowTint: Record<Position["risk"], string> = {
  danger: "bg-rose-500/[0.04]",
  warning: "bg-amber-500/[0.03]",
  safe: "",
};

export function PositionsTable({ positions }: { positions: Position[] }) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-zinc-800 lg:block">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900/80 text-left text-xs uppercase tracking-wide text-zinc-400">
            <tr>
              <th className="px-4 py-3">Market</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Leverage</th>
              <th className="px-4 py-3">Entry</th>
              <th className="px-4 py-3">Mark</th>
              <th className="px-4 py-3">Liq. price</th>
              <th className="px-4 py-3">To liq.</th>
              <th className="px-4 py-3">Funding</th>
              <th className="px-4 py-3">PnL</th>
              <th className="px-4 py-3">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {positions.map((p) => (
              <tr key={p.id} className={`tabular-nums ${rowTint[p.risk]}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-100">{p.market}-PERP</span>
                    <SideTag side={p.side} />
                  </div>
                  <div className="mt-1">
                    <VenueTag venue={p.venue} />
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>{fmtUsd(p.sizeUsd)}</div>
                  <div className="text-xs text-zinc-500">
                    {fmtNum(p.sizeBase)} {p.market}
                  </div>
                </td>
                <td className="px-4 py-3"><Leverage p={p} /></td>
                <td className="px-4 py-3">{fmtPrice(p.entryPrice)}</td>
                <td className="px-4 py-3">{fmtPrice(p.markPrice)}</td>
                <td className="px-4 py-3">{fmtPrice(p.liquidationPrice)}</td>
                <td className="px-4 py-3"><LiqBar pct={p.distanceToLiqPct} /></td>
                <td className="px-4 py-3 text-xs"><Funding f={p.funding} /></td>
                <td className={`px-4 py-3 ${(p.pnlUsd ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{fmtUsd(p.pnlUsd, true)}</td>
                <td className="px-4 py-3"><RiskBadge level={p.risk} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile / tablet cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
        {positions.map((p) => (
          <div key={p.id} className={`rounded-xl border border-zinc-800 p-4 tabular-nums ${rowTint[p.risk]}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zinc-100">{p.market}-PERP</span>
                  <SideTag side={p.side} />
                </div>
                <div className="mt-1"><VenueTag venue={p.venue} /></div>
              </div>
              <RiskBadge level={p.risk} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-zinc-500">Size</dt>
              <dd className="text-right">{fmtUsd(p.sizeUsd)}</dd>
              <dt className="text-zinc-500">Leverage</dt>
              <dd className="text-right"><Leverage p={p} /></dd>
              <dt className="text-zinc-500">Entry</dt>
              <dd className="text-right">{fmtPrice(p.entryPrice)}</dd>
              <dt className="text-zinc-500">Mark</dt>
              <dd className="text-right">{fmtPrice(p.markPrice)}</dd>
              <dt className="text-zinc-500">Liq. price</dt>
              <dd className="text-right">{fmtPrice(p.liquidationPrice)}</dd>
              <dt className="text-zinc-500">To liq.</dt>
              <dd className="flex justify-end"><LiqBar pct={p.distanceToLiqPct} /></dd>
              <dt className="text-zinc-500">Funding</dt>
              <dd className="text-right text-xs"><Funding f={p.funding} /></dd>
              <dt className="text-zinc-500">PnL</dt>
              <dd className={`text-right ${(p.pnlUsd ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{fmtUsd(p.pnlUsd, true)}</dd>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
