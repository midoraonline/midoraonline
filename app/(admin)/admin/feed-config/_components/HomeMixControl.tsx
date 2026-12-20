"use client";

const LANES = [
  { key: "products", label: "Products", color: "bg-accent" },
  { key: "services", label: "Services", color: "bg-sky-500" },
  { key: "jobs", label: "Jobs and opportunities", color: "bg-violet-500" },
] as const;

/**
 * Home mix per block: services and jobs are set; products take what's left, so it always adds up.
 * When one type runs out of listings, the others fill its places.
 */
export default function HomeMixControl({
  block,
  services,
  jobs,
  defaults,
  onChange,
}: {
  block: number;
  services: number;
  jobs: number;
  defaults: { services: number; jobs: number };
  onChange: (next: { services: number; jobs: number }) => void;
}) {
  const products = Math.max(block - services - jobs, 0);
  const counts = { products, services, jobs };
  const changed = services !== defaults.services || jobs !== defaults.jobs;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">Home mix</p>
          <p className="mt-0.5 text-xs text-muted">
            What to show in every {block} cards on Home. If one type runs out, the others fill its places.
          </p>
        </div>
        {changed ? (
          <button
            type="button"
            onClick={() => onChange(defaults)}
            className="dm-focus shrink-0 rounded-md px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"
          >
            Back to default
          </button>
        ) : (
          <span className="shrink-0 rounded-md bg-surface-subtle px-2 py-1 text-xs text-muted">Default</span>
        )}
      </div>

      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-subtle" role="img" aria-label={LANES.map((l) => `${counts[l.key]} ${l.label}`).join(", ")}>
        {LANES.map((l) => (
          <span key={l.key} className={`${l.color} transition-[width]`} style={{ width: `${(counts[l.key] / block) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/85">
        {LANES.map((l) => (
          <li key={l.key} className="inline-flex items-center gap-1.5 tabular-nums">
            <span className={`size-2.5 rounded-full ${l.color}`} aria-hidden />
            <span className="font-semibold">{counts[l.key]}</span> {l.label}
          </li>
        ))}
      </ul>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {(["services", "jobs"] as const).map((key) => {
          const other = key === "services" ? jobs : services;
          const label = LANES.find((l) => l.key === key)!.label;
          return (
            <label key={key} className="block">
              <span className="flex justify-between text-xs font-medium text-foreground/85">
                {label}
                <span className="tabular-nums">{counts[key]} of {block}</span>
              </span>
              <input
                type="range"
                min={0}
                max={block - other}
                step={1}
                value={counts[key]}
                onChange={(e) => onChange({ services, jobs, [key]: Number(e.target.value) })}
                className="mt-2 h-2 w-full cursor-pointer accent-[color:var(--accent)]"
              />
            </label>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">Products get the rest: {products} of {block}.</p>
    </div>
  );
}
