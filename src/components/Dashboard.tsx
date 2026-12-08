"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { shortAddr } from "@/lib/format";
import { DANGER_BELOW_PCT, WARNING_BELOW_PCT } from "@/lib/risk";
import { VENUE_LABEL, type PositionsResponse } from "@/lib/types";
import { FundingPanel } from "./FundingPanel";
import { PositionsTable } from "./PositionsTable";
import { SummaryCards } from "./SummaryCards";
import { WalletCollateral } from "./WalletCollateral";

const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false },
);

const REFRESH_MS = 20_000;
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function Dashboard() {
  const { publicKey } = useWallet();
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<string | null>(null);
  const [data, setData] = useState<PositionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [now, setNow] = useState(0);
  const [sampleLoading, setSampleLoading] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async (addr: string, silent = false) => {
    const id = ++requestId.current;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/positions?address=${addr}`);
      const json = await res.json();
      if (id !== requestId.current) return;
      if (!res.ok) throw new Error(json.error ?? "Request failed");
      setData(json);
      setError(null);
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  const track = useCallback(
    (addr: string) => {
      setAddress(addr);
      setInput(addr);
      setData(null);
      setError(null);
      const url = new URL(window.location.href);
      url.searchParams.set("address", addr);
      window.history.replaceState(null, "", url);
      load(addr);
    },
    [load],
  );

  // Initial address: ?address= in URL, otherwise the connected wallet.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("address");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only URL on mount
    if (fromUrl && BASE58.test(fromUrl)) track(fromUrl);
  }, [track]);

  useEffect(() => {
    if (publicKey) {
      const addr = publicKey.toBase58();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with external wallet state
      if (addr !== address) track(addr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicKey]);

  useEffect(() => {
    if (!address) return;
    const t = setInterval(() => {
      load(address, true);
      setRefreshKey((k) => k + 1);
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [address, load]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = input.trim();
    if (!BASE58.test(a)) {
      setError("That doesn't look like a Solana address.");
      return;
    }
    track(a);
  };

  const trySample = async () => {
    setSampleLoading(true);
    try {
      const r = await fetch("/api/sample");
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      track(j.address);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not find a sample trader");
    } finally {
      setSampleLoading(false);
    }
  };

  const positionMarkets = [...new Set((data?.positions ?? []).map((p) => p.market))];
  const ago = data && now ? Math.max(0, Math.round((now - data.fetchedAt) / 1000)) : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-emerald-400 font-black text-zinc-950">
            ◎
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Perps Risk</h1>
            <p className="text-xs text-zinc-400">Liquidation risk across Solana perp venues</p>
          </div>
        </div>
        <WalletMultiButton />
      </header>

      <section className="rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 p-5 sm:p-6">
        <h2 className="text-xl font-semibold sm:text-2xl">How close are you to getting liquidated?</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Connect a wallet or paste any address to see open positions on{" "}
          <span className="text-lime-300">Jupiter Perps</span> and <span className="text-sky-300">Pacifica</span> in one view. Read-only, nothing to sign.
        </p>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Solana wallet address"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 font-mono text-sm outline-none placeholder:text-zinc-600 focus:border-violet-500"
          />
          <button type="submit" className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50" disabled={loading}>
            {loading ? "Loading…" : "Check risk"}
          </button>
          <button
            type="button"
            onClick={trySample}
            disabled={sampleLoading}
            className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            {sampleLoading ? "Finding trader…" : "Try a live trader"}
          </button>
        </form>
        <p className="mt-3 text-xs text-zinc-500">
          Risk badge: <span className="text-rose-300">Danger</span> &lt; {DANGER_BELOW_PCT}% from liquidation ·{" "}
          <span className="text-amber-300">Warning</span> &lt; {WARNING_BELOW_PCT}% · <span className="text-emerald-300">Safe</span> otherwise
        </p>
      </section>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}

      {address && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-zinc-400">Tracking</span>
              <a
                href={`https://solscan.io/account/${address}`}
                target="_blank"
                rel="noreferrer"
                className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-zinc-200 hover:bg-zinc-700"
                title={address}
              >
                {shortAddr(address)}
              </a>
              {data?.venues.map((v) => (
                <span
                  key={v.venue}
                  title={v.error}
                  className={`rounded-full px-2 py-0.5 text-xs ring-1 ring-inset ${
                    v.ok ? "text-zinc-300 ring-zinc-700" : "text-rose-300 ring-rose-500/40"
                  }`}
                >
                  {VENUE_LABEL[v.venue]}: {v.ok ? `${v.positions.length} open` : "unavailable"}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-zinc-500">
              {ago !== null && <span>Updated {ago}s ago · auto-refresh {REFRESH_MS / 1000}s</span>}
              <button
                onClick={() => {
                  load(address);
                  setRefreshKey((k) => k + 1);
                }}
                className="rounded border border-zinc-700 px-2 py-1 text-zinc-300 hover:bg-zinc-800"
              >
                Refresh
              </button>
            </div>
          </div>

          <WalletCollateral address={address} refreshKey={refreshKey} />

          {!data && loading && <SkeletonRows />}

          {data && data.positions.length > 0 && (
            <>
              <SummaryCards positions={data.positions} />
              <PositionsTable positions={data.positions} />
            </>
          )}

          {data && data.positions.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-700 px-4 py-10 text-center text-sm text-zinc-400">
              No open positions found on {data.venues.filter((v) => v.ok).map((v) => VENUE_LABEL[v.venue]).join(" or ")}.
              <button onClick={trySample} className="ml-1 text-violet-300 underline underline-offset-2">
                Try a live trader
              </button>
            </div>
          )}
        </section>
      )}

      <FundingPanel markets={positionMarkets} refreshKey={refreshKey} />

      <footer className="mt-auto pt-4 text-center text-xs text-zinc-600">
        Data from Jupiter Perps API & Pacifica API. Not financial advice. Liquidation prices are venue-reported estimates.
      </footer>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-900" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl bg-zinc-900" />
    </div>
  );
}
