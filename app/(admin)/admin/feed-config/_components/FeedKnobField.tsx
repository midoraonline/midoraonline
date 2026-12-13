import { fillKnobText, KNOBS, knobLabel, UNIT_LABEL } from "@/lib/feedKnobs";

type Props = {
  name: string;
  value: string;
  defaultValue: number | undefined;
  bounds?: readonly [number, number];
  values: Record<string, string>;
  onChange: (value: string) => void;
};

export function knobRangeError(value: string, bounds?: readonly [number, number]): string | null {
  if (value.trim() === "" || !Number.isFinite(Number(value))) return "Enter a number.";
  if (!bounds) return null;
  const n = Number(value);
  return n < bounds[0] || n > bounds[1] ? `Use a number from ${bounds[0]} to ${bounds[1]}.` : null;
}

export default function FeedKnobField({ name, value, defaultValue, bounds, values, onChange }: Props) {
  const knob = KNOBS[name];
  const label = knobLabel(name, values);
  const changed = String(defaultValue ?? "") !== value;
  const help = knob ? fillKnobText(knob.help, values) : null;

  if (knob?.toggle) {
    return (
      <label className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5 sm:col-span-2 lg:col-span-3">
        <span>
          <span className="block text-sm font-medium">{label}</span>
          {help ? <span className="mt-0.5 block text-xs text-muted">{help}</span> : null}
          <span className="mt-1 block font-mono text-[10px] text-muted/80">{name}</span>
        </span>
        <input
          type="checkbox"
          checked={Number(value) > 0}
          onChange={(e) => onChange(e.target.checked ? "1" : "0")}
          className="mt-1 size-4 shrink-0 accent-[color:var(--accent)]"
        />
      </label>
    );
  }

  const error = knobRangeError(value, bounds);
  return (
    <label className="block rounded-lg border border-border/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium leading-snug">{label}</span>
        {changed ? <span className="shrink-0 text-xs text-[color:var(--warning)]">Changed</span> : null}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="number"
          step="any"
          min={bounds?.[0]}
          max={bounds?.[1]}
          value={value}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-lg border px-3 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/50 ${
            error ? "border-rose-500/60" : changed ? "border-amber-500/40 bg-amber-500/[0.04]" : "border-border bg-surface"
          }`}
        />
        {knob ? <span className="shrink-0 text-xs text-muted">{UNIT_LABEL[knob.unit]}</span> : null}
      </div>
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
      {help ? <p className="mt-1.5 text-xs text-muted">{help}</p> : null}
      {knob?.raise ? (
        <p className="mt-1 text-xs text-muted">
          <span className="font-medium text-foreground/80">Higher: </span>
          {fillKnobText(knob.raise, values)}
        </p>
      ) : null}
      <p className="mt-1.5 text-[10px] text-muted/80">
        Default {String(defaultValue)}
        {bounds ? ` · Allowed ${bounds[0]}–${bounds[1]}` : ""}
        <span className="ml-1.5 font-mono">{name}</span>
      </p>
    </label>
  );
}
