"use client";

import { useId } from "react";

export type SliderStop = { value: number; label: string; say: string };

/**
 * One plain-language control: a slider over a few named stops (or a number range),
 * with a sentence saying what buyers will see at the current position.
 */
export default function FeedSlider({
  title,
  help,
  value,
  defaultValue,
  onChange,
  stops,
  range,
  error,
}: {
  title: string;
  help: string;
  value: number;
  defaultValue: number;
  onChange: (v: number) => void;
  /** Named positions; the slider moves between them. */
  stops?: SliderStop[];
  /** Or a whole-number range with its own sentence. */
  range?: { min: number; max: number; say: (v: number) => string; ends: [string, string] };
  error?: string | null;
}) {
  const id = useId();
  const index = stops ? Math.max(stops.findIndex((s) => s.value === value), 0) : 0;
  const min = stops ? 0 : range!.min;
  const max = stops ? stops.length - 1 : range!.max;
  const pos = stops ? index : value;
  const say = stops ? stops[index].say : range!.say(value);
  const changed = value !== defaultValue;
  const defaultPos = stops ? stops.findIndex((s) => s.value === defaultValue) : defaultValue;
  const ends = stops ? [stops[0].label, stops[stops.length - 1].label] : range!.ends;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="text-sm font-semibold text-foreground">
            {title}
          </label>
          <p className="mt-0.5 text-xs text-muted">{help}</p>
        </div>
        {changed ? (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className="dm-focus shrink-0 rounded-md px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"
          >
            Back to default
          </button>
        ) : (
          <span className="shrink-0 rounded-md bg-surface-subtle px-2 py-1 text-xs text-muted">Default</span>
        )}
      </div>

      <div className="relative mt-4">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={1}
          value={pos}
          aria-valuetext={stops ? stops[index].label : say}
          onChange={(e) => onChange(stops ? stops[Number(e.target.value)].value : Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-[color:var(--accent)]"
        />
        {/* Tick for the default, so admins can always find their way back. */}
        {defaultPos >= 0 && max > min ? (
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-2 h-1.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground/30"
            style={{ left: `calc(${((defaultPos - min) / (max - min)) * 100}% + ${8 - ((defaultPos - min) / (max - min)) * 16}px)` }}
          />
        ) : null}
      </div>
      <div className="mt-2 flex justify-between gap-4 text-[11px] text-muted">
        <span>{ends[0]}</span>
        <span className="text-right">{ends[1]}</span>
      </div>

      <p
        className={`mt-3 rounded-lg px-3 py-2 text-sm ${error ? "bg-error-subtle text-error" : "bg-surface-subtle text-foreground"}`}
        aria-live="polite"
      >
        {stops ? <span className="font-semibold">{stops[index].label}. </span> : null}
        {error ?? say}
      </p>
    </div>
  );
}
