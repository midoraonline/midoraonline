export function ms(n: number): string {
  if (!n) return "0 ms";
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)} s`;
  return `${Math.round(n)} ms`;
}

export function count(n: number): string {
  return new Intl.NumberFormat().format(n);
}

export function pct(part: number, whole: number): string {
  if (!whole) return "0%";
  const v = (part / whole) * 100;
  return `${v < 1 && v > 0 ? v.toFixed(2) : v.toFixed(1)}%`;
}

export function clock(iso: string, withDate = false): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, withDate ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { hour: "2-digit", minute: "2-digit" });
}

export function duration(seconds: number): string {
  const d = Math.floor(seconds / 86_400);
  const h = Math.floor((seconds % 86_400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Tone for a response time: under 500 ms fine, under 1.5 s slow, above that bad. */
export function speedTone(n: number): "ok" | "warn" | "bad" {
  if (n < 500) return "ok";
  if (n < 1500) return "warn";
  return "bad";
}
