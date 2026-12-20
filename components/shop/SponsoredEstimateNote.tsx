import type { SponsoredEstimate } from "@/lib/api/listingActions";

const pct = (share: number) => `${Math.round(share * 100)}%`;
const times = (n: number) => (n === 1 ? "1 time" : `${n.toLocaleString()} times`);

/** Before paying: where a sponsored listing will show, how often, and for how long, in plain words. */
export default function SponsoredEstimateNote({ estimate: e, days }: { estimate: SponsoredEstimate; days: number }) {
  if (!e.row_live) {
    return (
      <p className="rounded-lg bg-warning-subtle px-3 py-2 text-xs leading-relaxed text-foreground">
        The Sponsored row on Home only shows once {e.row_min} sponsored listings are live. Right now there would be{" "}
        {e.others + 1}, so your listing would not show there yet.
      </p>
    );
  }

  const always = e.in_row >= 0.995;
  const lines = [
    always
      ? `In the Sponsored row on every Home visit. ${e.others} other listing${e.others === 1 ? "" : "s"} share the ${e.row_size} places.`
      : `In the Sponsored row on about ${pct(e.in_row)} of Home visits. ${e.others} other listings take turns for ${e.row_size} places.`,
    e.usual_position
      ? `Usually card ${e.usual_position} of ${e.row_size}. In the first 3 cards, seen without swiping, on about ${pct(e.first_three)} of visits.`
      : null,
    e.visits_per_day > 0
      ? `About ${times(e.in_row_per_day)} a day in the row (${times(e.first_three_per_day)} in the first 3), or about ${(e.in_row_per_day * days).toLocaleString()} over ${days} day${days === 1 ? "" : "s"}. Based on about ${e.visits_per_day.toLocaleString()} Home visits a day last week.`
      : "We don't have enough Home visits yet to count views a day.",
    `The row is reordered for each buyer every ${e.reorder_minutes} minute${e.reorder_minutes === 1 ? "" : "s"}, so your place changes through the day.`,
  ].filter(Boolean);

  return (
    <div className="space-y-1 rounded-lg bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-foreground/90">
      <p className="font-semibold text-foreground">What to expect</p>
      <ul className="list-disc space-y-0.5 pl-4">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <p className="text-muted">This is an estimate. Real numbers depend on how many people open Midora and on other sponsored listings.</p>
    </div>
  );
}
