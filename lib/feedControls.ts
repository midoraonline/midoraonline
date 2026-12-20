// The few Home feed controls admins see, mapped onto the API's tuning keys (nestapi `FEED_DEFAULTS`).
// Every other key keeps its saved value: the page never shows or resets it.

export type Tuning = Record<string, number>;

export type FeedControls = {
  /** −2 newest first … 0 balanced … +2 most complete first. */
  balance: number;
  /** Discovery places per block for good listings few buyers have seen (0 = off). */
  discovery: number;
  /** Percent of quality taken from the AI check (the rest is completeness). */
  aiShare: number;
  /** 0 off … 2 = twice the default weight on the buyer's area. */
  nearby: number;
  services: number;
  jobs: number;
  sellerCap: number;
  boostedSpot: number;
  /** Minutes one Home order lasts before a new visit reorders it. */
  reorderMinutes: number;
  /** Sponsored listings in the row above Home. */
  sponsoredRowSize: number;
};

/** Points moved between quality and newness per balance step. */
export const BALANCE_STEP = 10;
export const SCALE_STEPS = [0, 0.5, 1, 1.5, 2] as const;
export const REORDER_MINUTES = [1, 2, 5, 15, 30, 60] as const;
export const AI_SHARES = [0, 20, 40, 60] as const;

const PHASES = ["EARLY", "MID", "LATE"] as const;
const AREA_KEYS = ["LOCATION_WEIGHT_MID", "LOCATION_WEIGHT_PRODUCT", "LOCATION_WEIGHT_SERVICE", "LOCATION_WEIGHT_OPPORTUNITY"];
const MIX_KEYS = ["PRODUCT_SHARE", "SERVICE_SHARE", "OPPORTUNITY_SHARE"] as const;

/** Every key these controls write. The page saves only these; others keep their saved overrides. */
export const CONTROL_KEYS = [
  ...PHASES.flatMap((p) => [`${p}_QUALITY_WEIGHT`, `${p}_FRESHNESS_WEIGHT`]),
  "DISCOVERY_PER_BLOCK",
  "AI_QUALITY_SHARE",
  ...AREA_KEYS,
  ...MIX_KEYS,
  "SELLER_CAP_PER_BLOCK",
  "PAID_SLOT_POSITION",
  "FEED_SESSION_MINUTES",
  "SPONSORED_ROW_SIZE",
];

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const nearestStep = (x: number) => SCALE_STEPS.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), 1 as number);

/** Per-block counts from shares, largest remainder (same as the API's `laneTargets`). */
export function mixCounts(t: Tuning): [number, number, number] {
  const block = Math.max(Math.trunc(t.BLOCK_SIZE) || 0, 0);
  const raw = MIX_KEYS.map((k) => Math.max(Number(t[k]) || 0, 0));
  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum <= 0) return [block, 0, 0];
  const exact = raw.map((r) => (r / sum) * block);
  const out = exact.map(Math.floor) as [number, number, number];
  let left = block - out.reduce((a, b) => a + b, 0);
  for (const i of exact.map((_, i) => i).sort((a, b) => exact[b] - out[b] - (exact[a] - out[a]) || a - b)) {
    if (left-- <= 0) break;
    out[i] += 1;
  }
  return out;
}

/** Read the controls from the effective tuning (defaults + saved overrides). */
export function readControls(t: Tuning, d: Tuning): FeedControls {
  const shift = avg(PHASES.map((p) => t[`${p}_QUALITY_WEIGHT`] - d[`${p}_QUALITY_WEIGHT`]));
  const ratio = (keys: string[]) => avg(keys.filter((k) => d[k] > 0).map((k) => t[k] / d[k]));
  const [, services, jobs] = mixCounts(t);
  return {
    balance: clamp(Math.round(shift / BALANCE_STEP), -2, 2),
    discovery: clamp(Math.round(t.DISCOVERY_PER_BLOCK), 0, 3),
    aiShare: AI_SHARES.reduce((best, s) => (Math.abs(s - t.AI_QUALITY_SHARE) < Math.abs(best - t.AI_QUALITY_SHARE) ? s : best), 40 as number),
    nearby: nearestStep(ratio(AREA_KEYS)),
    services,
    jobs,
    sellerCap: t.SELLER_CAP_PER_BLOCK,
    boostedSpot: t.PAID_SLOT_POSITION,
    reorderMinutes: REORDER_MINUTES.reduce((best, m) => (Math.abs(m - t.FEED_SESSION_MINUTES) < Math.abs(best - t.FEED_SESSION_MINUTES) ? m : best), 5 as number),
    sponsoredRowSize: t.SPONSORED_ROW_SIZE,
  };
}

/** Tuning values the controls produce, for CONTROL_KEYS only. Phase differences in the defaults are kept. */
export function controlValues(c: FeedControls, d: Tuning): Tuning {
  const out: Tuning = {};
  const shift = c.balance * BALANCE_STEP;
  for (const p of PHASES) {
    out[`${p}_QUALITY_WEIGHT`] = clamp(d[`${p}_QUALITY_WEIGHT`] + shift, 0, 100);
    out[`${p}_FRESHNESS_WEIGHT`] = clamp(d[`${p}_FRESHNESS_WEIGHT`] - shift, 0, 100);
  }
  out.DISCOVERY_PER_BLOCK = c.discovery;
  out.AI_QUALITY_SHARE = c.aiShare;
  for (const k of AREA_KEYS) out[k] = clamp(Math.round(d[k] * c.nearby), 0, 100);
  const block = Math.max(Math.trunc(d.BLOCK_SIZE) || 20, 1);
  const products = Math.max(block - c.services - c.jobs, 0);
  const counts = [products, c.services, c.jobs];
  const defaults = mixCounts(d);
  // Untouched mix keeps the exact default shares (0.6, not 12/20 rounded).
  MIX_KEYS.forEach((k, i) => (out[k] = counts.every((n, j) => n === defaults[j]) ? d[k] : counts[i] / block));
  out.SELLER_CAP_PER_BLOCK = c.sellerCap;
  out.PAID_SLOT_POSITION = c.boostedSpot;
  out.FEED_SESSION_MINUTES = c.reorderMinutes;
  out.SPONSORED_ROW_SIZE = c.sponsoredRowSize;
  return out;
}

/** Which tuning keys each control writes. */
const GROUPS: Record<keyof FeedControls, string[]> = {
  balance: PHASES.flatMap((p) => [`${p}_QUALITY_WEIGHT`, `${p}_FRESHNESS_WEIGHT`]),
  discovery: ["DISCOVERY_PER_BLOCK"],
  aiShare: ["AI_QUALITY_SHARE"],
  nearby: AREA_KEYS,
  services: [...MIX_KEYS],
  jobs: [...MIX_KEYS],
  sellerCap: ["SELLER_CAP_PER_BLOCK"],
  boostedSpot: ["PAID_SLOT_POSITION"],
  reorderMinutes: ["FEED_SESSION_MINUTES"],
  sponsoredRowSize: ["SPONSORED_ROW_SIZE"],
};

/**
 * Overrides to save: saved overrides for keys the page doesn't show, plus control values that differ from the default.
 * A control left where it was read keeps its old saved numbers, so saving one slider never rewrites the others.
 */
export function buildOverrides(c: FeedControls, d: Tuning, saved: Tuning): Tuning {
  const effective = { ...d, ...saved };
  const before = readControls(effective, d);
  const computed = controlValues(c, d);
  const moved = new Set(
    (Object.keys(GROUPS) as (keyof FeedControls)[]).filter((k) => before[k] !== c[k]).flatMap((k) => GROUPS[k]),
  );
  const out: Tuning = Object.fromEntries(Object.entries(saved).filter(([k]) => !CONTROL_KEYS.includes(k)));
  for (const k of CONTROL_KEYS) {
    const v = moved.has(k) ? computed[k] : effective[k];
    if (v !== d[k]) out[k] = v;
  }
  return out;
}
