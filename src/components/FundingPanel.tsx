"use client";

import { useEffect, useState } from "react";
import { fmtPrice } from "@/lib/format";
import type { MarketFunding } from "@/lib/types";

const rate = (n: number | undefined, signed = true) =>
  n === undefined ? "—" : `${signed && n > 0 ? "+" : ""}${n.toFixed(4)}%`;
export function FundingPanel({ markets, refreshKey }: { markets: string[]; refreshKey: number }) {
  const [rows, setRows] = useState<MarketFunding[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = markets.join(",");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/funding?markets=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((d: { markets: MarketFunding[] }) => {
        if (!cancelled) {
          setRows(d.markets);
          setError(null);
        }
      })
      .catch(() => !cancelled && setError("Could not load funding rates"));
    return () => {
      cancelled = true;
    };
  }, [key, refreshKey]);

  const symbols = [...new Set((rows ?? []).map((r) => r.market))];
  const order = (s: string) => {
    const i = markets.indexOf(s);
    return i === -1 ? 999 : i;
  };
  symbols.sort((a, b) => order(a) - order(b));

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800 px-4 py-3">
        <h2 className="font-semibold">Funding & borrow rates</h2>
        <p className="text-xs text-zinc-500">Hourly. Pacifica: + means longs pay shorts. Jupiter: borrow fee paid by the position.</p>
      </header>
      {error && <p className="px-4 py-3 text-sm text-rose-300">{error}</p>}
      {!rows && !error && <p className="px-4 py-6 text-sm text-zinc-500">Loading rates…</p>}
      {rows && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-2">Market</th>
                <th className="px-4 py-2">Pacifica mark</th>
                <th className="px-4 py-2">Pacifica funding</th>
                <th className="px-4 py-2">Jupiter mark</th>
                <th className="px-4 py-2">Jup long borrow</th>
                <th className="px-4 py-2">Jup short borrow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {symbols.map((s) => {
                const pac = rows.find((r) => r.venue === "pacifica" && r.market === s);
                const jup = rows.find((r) => r.venue === "jupiter" && r.market === s);
                return (
                  <tr key={s}>
                    <td className="px-4 py-2 font-medium">{s}</td>
                    <td className="px-4 py-2">{fmtPrice(pac?.markPrice)}</td>
                    <td className="px-4 py-2 text-zinc-300">{rate(pac?.fundingPctHourly)}</td>
                    <td className="px-4 py-2">{fmtPrice(jup?.markPrice)}</td>
                    <td className="px-4 py-2 text-zinc-300">{rate(jup?.longBorrowPctHourly, false)}</td>
                    <td className="px-4 py-2 text-zinc-300">{rate(jup?.shortBorrowPctHourly, false)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
