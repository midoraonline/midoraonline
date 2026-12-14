const PHASES = [
  { prefix: "EARLY", name: "Starting", when: (v: Record<string, string>) => `under ${v.MVP_MID_MIN} listings` },
  { prefix: "MID", name: "Growing", when: (v: Record<string, string>) => `${v.MVP_MID_MIN}–${v.MVP_LATE_MIN} listings` },
  { prefix: "LATE", name: "Established", when: (v: Record<string, string>) => `${v.MVP_LATE_MIN}+ listings` },
] as const;

const STEPS = [
  "Hide what shouldn't show: expired jobs, paused shops, high scam risk, and listings below the minimum quality.",
  "Score the rest: quality + newness + fair turn, using the weights for the current phase. Extra points and penalties come next.",
  "If the buyer picked an area, blend in how close each listing is.",
  "Lay out Home in blocks: limit cards per seller, mix products, services and jobs, avoid long runs of one category, and keep trial, wildcard and paid spots.",
];

/** Plain-language summary of the ranking, with the live phase weights. */
export default function HowHomeRanks({ values }: { values: Record<string, string> }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <h2 className="text-sm font-semibold">How Home decides the order</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-muted">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {PHASES.map(({ prefix, name, when }) => {
          const q = Number(values[`${prefix}_QUALITY_WEIGHT`]) || 0;
          const f = Number(values[`${prefix}_FRESHNESS_WEIGHT`]) || 0;
          const e = Number(values[`${prefix}_EXPOSURE_WEIGHT`]) || 0;
          const total = q + f + e;
          return (
            <div key={prefix} className="rounded-lg bg-surface-subtle px-3 py-2 text-xs">
              <p className="font-medium">
                {name} <span className="font-normal text-muted">· {when(values)}</span>
              </p>
              <p className="mt-1 tabular-nums text-muted">
                Quality {q} · Newness {f} · Fair turn {e}
              </p>
              {total !== 100 ? <p className="mt-1 text-[color:var(--warning)]">These add up to {total}, not 100. That&apos;s allowed, but scores are harder to compare.</p> : null}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">
        Tip: change one or two settings at a time, open Preview feed to see Home with your changes, then save. You can always reset to the defaults.
      </p>
    </section>
  );
}
