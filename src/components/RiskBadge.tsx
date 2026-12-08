import type { RiskLevel } from "@/lib/types";

const STYLES: Record<RiskLevel, { label: string; cls: string; dot: string }> = {
  safe: { label: "Safe", cls: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30", dot: "bg-emerald-400" },
  warning: { label: "Warning", cls: "bg-amber-500/10 text-amber-300 ring-amber-500/30", dot: "bg-amber-400" },
  danger: { label: "Danger", cls: "bg-rose-500/15 text-rose-300 ring-rose-500/40", dot: "bg-rose-400 animate-pulse" },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const s = STYLES[level];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
