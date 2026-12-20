"use client";

import { useEffect, useRef, useState } from "react";
import type { FeedPreviewSide } from "@/lib/api/admin";

type Score = FeedPreviewSide["scores"][string];

const PARTS: { key: string; label: string; color: string }[] = [
  { key: "quality", label: "Quality", color: "bg-emerald-500" },
  { key: "freshness", label: "New", color: "bg-sky-500" },
  { key: "engagement", label: "Buyer interest", color: "bg-amber-500" },
  { key: "trust", label: "Seller trust", color: "bg-teal-500" },
];

const REASON: Record<string, string> = {
  ranked: "Highest score left",
  type_mix: "Keeps products, services and jobs mixed",
  quality_floor_relaxed: "Not enough strong listings for the first screen",
  type_run_relaxed: "Allowed a longer run of one type",
  subcategory_run_relaxed: "Allowed a longer run of one category",
  seller_gap_relaxed: "Next to the same seller (no other choice)",
  seller_cap_3: "Seller limit raised to 3 (not enough other sellers)",
  seller_cap_4: "Seller limit raised to 4 (not enough other sellers)",
  seller_cap_open: "Seller limit lifted (not enough other sellers)",
  paid: "Paid spot",
  wildcard: "Wildcard: a good listing from further down, for variety",
  discovery: "Discovery: a good listing few buyers have seen yet",
};

const RING: Record<string, string> = { local: "in the buyer's area", nearby: "nearby", wider: "rest of Uganda" };

const tone = (s: number) => (s >= 60 ? "bg-success-subtle text-success" : s >= 40 ? "bg-warning-subtle text-warning" : "bg-error-subtle text-error");
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** One fixed-height line per card (score + bar + Why); the breakdown opens over the grid so cards stay aligned. */
export default function ScoreBlock({ info, mode }: { info?: Score; mode?: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!info || info.score === null) {
    const paid = mode === "boosted" || mode === "sponsored" || info?.reason === "paid";
    return <p className="flex h-8 items-center truncate text-[11px] text-muted">{paid ? "Paid spot, not scored" : "No score"}</p>;
  }

  const parts = PARTS.filter((p) => (info.parts[p.key] ?? 0) > 0);
  const penalty = Math.abs(info.parts.penalty ?? 0);
  const areaShift = info.base !== null ? info.score - info.base : 0;
  const why = mode === "exploration" || mode === "discovery" ? REASON.discovery : (REASON[info.reason ?? ""] ?? null);

  return (
    <div ref={ref} className="relative flex h-8 items-center gap-2">
      <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-sm font-bold tabular-nums ${tone(info.score)}`}>{n1(info.score)}</span>
      <span className="flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-subtle" aria-hidden>
        {parts.map((p) => (
          <span key={p.key} className={p.color} style={{ width: `${Math.min(100, info.parts[p.key])}%` }} />
        ))}
      </span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="dm-focus shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-accent hover:bg-accent/10"
      >
        Why
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-20 mt-1 w-64 max-w-[80vw] space-y-1.5 rounded-xl border border-border bg-surface p-3 text-xs shadow-xl">
          <p className="font-semibold text-foreground">Score {n1(info.score)} out of 100</p>
          <ul className="space-y-0.5 tabular-nums text-foreground/85">
            {parts.map((p) => (
              <li key={p.key} className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${p.color}`} aria-hidden />
                <span className="flex-1">{p.label}</span>+{n1(info.parts[p.key])}
              </li>
            ))}
            {penalty ? <li className="flex justify-between text-error"><span>Scam risk</span>−{n1(penalty)}</li> : null}
            {info.area && Math.abs(areaShift) >= 0.05 ? (
              <li className={`flex justify-between ${areaShift > 0 ? "text-success" : "text-error"}`}>
                <span>Area ({info.area.ring ? RING[info.area.ring] ?? info.area.ring : "closeness"})</span>
                {areaShift > 0 ? "+" : "−"}
                {n1(Math.abs(areaShift))}
              </li>
            ) : null}
          </ul>
          {why ? <p className="border-t border-border pt-1.5 text-foreground/85">Why here: {why}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
