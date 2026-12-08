"use client";

import { useEffect, useState } from "react";
import { fmtNum, fmtUsd } from "@/lib/format";
import type { WalletBalances } from "@/lib/rpc";

export function WalletCollateral({ address, refreshKey }: { address: string; refreshKey: number }) {
  const [data, setData] = useState<WalletBalances | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/balances?address=${address}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: WalletBalances) => {
        if (!cancelled) {
          setData(d);
          setFailed(false);
        }
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [address, refreshKey]);

  if (failed && !data) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-sm tabular-nums">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-xs uppercase tracking-wide text-zinc-400">Wallet collateral</span>
        {data ? (
          <>
            <span>{fmtNum(data.sol, 3)} SOL</span>
            <span>{fmtNum(data.usdc, 2)} USDC</span>
            {data.totalUsd !== null && <span className="font-semibold text-zinc-100">≈ {fmtUsd(data.totalUsd)}</span>}
            <span className="text-xs text-zinc-500">available in wallet to top up margin</span>
          </>
        ) : (
          <span className="h-4 w-48 animate-pulse rounded bg-zinc-800" />
        )}
      </div>
      {data && (
        <span className="text-xs text-zinc-500">
          via {data.provider === "helius" ? <span className="text-orange-300">Helius RPC</span> : "public RPC"}
        </span>
      )}
    </div>
  );
}
