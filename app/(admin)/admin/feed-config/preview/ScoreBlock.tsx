import type { FeedPreviewSide } from "@/lib/api/admin";

type Score = FeedPreviewSide["scores"][string];

const PARTS: { key: string; label: string; color: string }[] = [
  { key: "quality", label: "Quality", color: "bg-emerald-500" },
  { key: "freshness", label: "Newness", color: "bg-sky-500" },
  { key: "exposure", label: "Fair turn", color: "bg-violet-500" },
  { key: "engagement", label: "Buyer interest", color: "bg-amber-500" },
  { key: "trust", label: "Seller trust", color: "bg-teal-500" },
];

const REASON: Record<string, string> = {
  ranked: "Highest score left",
  type_mix: "Type mix: placed to keep products, services and jobs balanced",
  quality_floor_relaxed: "First-screen quality limit relaxed (not enough strong listings)",
  type_run_relaxed: "Same-type run limit relaxed",
  subcategory_run_relaxed: "Same-category run limit relaxed",
  seller_gap_relaxed: "Next to the same seller (no other choice)",
  seller_cap_3: "Seller limit raised to 3 (not enough other sellers)",
  seller_cap_4: "Seller limit raised to 4 (not enough other sellers)",
  seller_cap_open: "Seller limit lifted (not enough other sellers)",
  paid: "Paid spot",
  wildcard: "Wildcard: a good listing from further down, picked for variety",
};

const RING: Record<string, string> = { local: "Near-you group", nearby: "Nearby group", wider: "Rest of Uganda group" };

const tone = (s: number) =>
  s >= 60 ? "bg-success-subtle text-success ring-success/30" : s >= 40 ? "bg-warning-subtle text-warning ring-warning/30" : "bg-error-subtle text-error ring-error/30";

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** The card's score as Home used it: total out of 100, what it is made of, and why the card sits in this place. */
export default function ScoreBlock({ info, mode }: { info?: Score; mode?: string | null }) {
  if (!info || info.score === null) {
    const paid = mode === "boosted" || mode === "sponsored" || info?.reason === "paid";
    return <p className="rounded-md bg-surface-subtle px-2 py-1 text-[11px] text-muted">{paid ? "Paid spot. Not ranked by score." : "No score for this card."}</p>;
  }
  const parts = PARTS.filter((p) => (info.parts[p.key] ?? 0) > 0);
  const penalty = Math.abs(info.parts.penalty ?? 0);
  const areaShift = info.base !== null ? info.score - info.base : 0;
  const why = mode === "exploration" ? "Trial spot: a good listing few buyers have seen" : (REASON[info.reason ?? ""] ?? null);

  return (
    <div className="space-y-1.5 rounded-lg border border-border bg-surface p-2 text-[11px]">
      <div className="flex items-baseline gap-2">
        <span className={`rounded-md px-2 py-0.5 text-base font-bold tabular-nums ring-1 ${tone(info.score)}`}>{n1(info.score)}</span>
        <span className="text-muted">out of 100</span>
        {info.area && Math.abs(areaShift) >= 0.05 ? (
          <span className={`ml-auto font-medium tabular-nums ${areaShift > 0 ? "text-success" : "text-error"}`}>
            {areaShift > 0 ? "+" : "−"}
            {n1(Math.abs(areaShift))} area
          </span>
        ) : null}
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-surface-subtle" role="img" aria-label={parts.map((p) => `${p.label} ${n1(info.parts[p.key])}`).join(", ")}>
        {parts.map((p) => (
          <span key={p.key} className={p.color} style={{ width: `${Math.min(100, info.parts[p.key])}%` }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-2 gap-y-0.5 tabular-nums text-foreground/80">
        {parts.map((p) => (
          <li key={p.key} className="inline-flex items-center gap-1">
            <span className={`size-2 rounded-full ${p.color}`} aria-hidden />
            {p.label} {n1(info.parts[p.key])}
          </li>
        ))}
        {penalty ? <li className="text-error">Scam-risk −{n1(penalty)}</li> : null}
      </ul>
      {info.area ? (
        <p className="text-muted">
          Area counts {info.area.weight}% · closeness {info.area.fit}/100{info.area.ring ? ` · ${RING[info.area.ring] ?? info.area.ring}` : ""}
        </p>
      ) : null}
      {why ? <p className="font-medium text-foreground/80">Why here: {why}</p> : null}
    </div>
  );
}
