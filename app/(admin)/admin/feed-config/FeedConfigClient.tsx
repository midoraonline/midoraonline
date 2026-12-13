"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { apiAdmin } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api/base";
import type { FeedConfigResponse, FeedConfigTestResponse } from "@/lib/api/admin";
import ConfirmDialog from "@/components/ConfirmDialog";
import { writeFeedDraft } from "@/lib/feedDraft";
import { fillKnobText, KNOB_GROUPS, knobLabel, SCORE_PART_LABEL } from "@/lib/feedKnobs";
import FeedKnobField, { knobRangeError } from "./_components/FeedKnobField";
import HowHomeRanks from "./_components/HowHomeRanks";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_TEXT, ErrorState, PageHeader, PageSkeleton } from "@/components/dashboard/ui";

const MIX_LANES = [
  { key: "PRODUCT_SHARE", label: "Products" },
  { key: "SERVICE_SHARE", label: "Services" },
  { key: "OPPORTUNITY_SHARE", label: "Opportunities" },
] as const;

type MixKey = (typeof MIX_LANES)[number]["key"];
type MixCounts = Record<MixKey, string>;

/** Mirrors the API's `laneTargets`: normalized shares, largest remainder, summing to the block size. */
function sharesToCounts(shares: Record<MixKey, number>, blockSize: number): Record<MixKey, number> {
  const block = Math.max(Math.trunc(blockSize) || 0, 0);
  const raw = MIX_LANES.map(({ key }) => ({ key, share: Math.max(Number(shares[key]) || 0, 0) }));
  const sum = raw.reduce((a, r) => a + r.share, 0);
  const out = { PRODUCT_SHARE: 0, SERVICE_SHARE: 0, OPPORTUNITY_SHARE: 0 } as Record<MixKey, number>;
  if (sum <= 0) return { ...out, PRODUCT_SHARE: block };
  const exact = raw.map((r, i) => ({ key: r.key, i, value: (r.share / sum) * block }));
  for (const e of exact) out[e.key] = Math.floor(e.value);
  let left = block - exact.reduce((a, e) => a + out[e.key], 0);
  for (const e of [...exact].sort((a, b) => b.value - Math.floor(b.value) - (a.value - Math.floor(a.value)) || a.i - b.i)) {
    if (left <= 0) break;
    out[e.key] += 1;
    left -= 1;
  }
  return out;
}

function fmt(n: number) {
  if (Number.isNaN(n)) return "—";
  if (Math.abs(n) >= 100) return n.toFixed(0);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  return n.toFixed(2);
}

export default function FeedConfigClient() {
  const [config, setConfig] = useState<FeedConfigResponse | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [test, setTest] = useState<FeedConfigTestResponse | null>(null);
  const [mix, setMix] = useState<MixCounts>({ PRODUCT_SHARE: "", SERVICE_SHARE: "", OPPORTUNITY_SHARE: "" });

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await apiAdmin.getFeedConfig();
      setConfig(res);
      const initial: Record<string, string> = {};
      for (const key of res.overridable_keys) {
        const eff = res.overrides[key] ?? res.defaults[key];
        initial[key] = String(eff ?? "");
      }
      setValues(initial);
      const shares = Object.fromEntries(MIX_LANES.map(({ key }) => [key, Number(initial[key])])) as Record<MixKey, number>;
      const counts = sharesToCounts(shares, Number(initial.BLOCK_SIZE));
      setMix(Object.fromEntries(MIX_LANES.map(({ key }) => [key, String(counts[key])])) as MixCounts);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't load feed settings. Try again."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const blockSize = Math.trunc(Number(values.BLOCK_SIZE)) || 0;
  const mixNumbers = MIX_LANES.map(({ key }) => (mix[key].trim() === "" ? NaN : Number(mix[key])));
  const mixTotal = mixNumbers.reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0);
  const mixError = mixNumbers.some((n) => !Number.isInteger(n) || n < 0)
    ? "Enter a whole number of 0 or more for each type."
    : blockSize <= 0
      ? "Set a block size of 1 or more."
      : mixTotal !== blockSize
        ? `These add up to ${mixTotal}. Change them so they add up to the block size (${blockSize}).`
        : null;

  // Type shares are edited as cards-per-block and saved as count / BLOCK_SIZE.
  const effective = useMemo(() => {
    if (mixError) return values;
    const out = { ...values };
    for (const { key } of MIX_LANES) {
      const share = Number(mix[key]) / blockSize;
      const def = Number(config?.defaults[key]);
      out[key] = Math.abs(share - def) < 1e-9 ? String(config?.defaults[key] ?? share) : String(share);
    }
    return out;
  }, [values, mix, mixError, blockSize, config]);

  const rangeErrors = useMemo(
    () =>
      KNOB_GROUPS.flatMap((g) => g.keys).filter(
        (key) => config?.overridable_keys.includes(key) && knobRangeError(values[key] ?? "", config.bounds?.[key]),
      ),
    [config, values],
  );
  const blocked = Boolean(mixError) || rangeErrors.length > 0;

  const changedKeys = useMemo(() => {
    if (!config) return [] as string[];
    const changed: string[] = [];
    for (const key of config.overridable_keys) {
      const def = String(config.defaults[key] ?? "");
      if ((effective[key] ?? "") !== def) changed.push(key);
    }
    return changed;
  }, [config, effective]);

  const buildOverrides = useCallback((): Record<string, number> => {
    if (!config) return {};
    const out: Record<string, number> = {};
    for (const key of config.overridable_keys) {
      const raw = effective[key];
      if (raw === undefined || raw === "") continue;
      const asNumber = Number(raw);
      if (Number.isNaN(asNumber)) continue;
      const def = Number(config.defaults[key]);
      if (Number.isFinite(def) && asNumber === def) continue;
      out[key] = asNumber;
    }
    return out;
  }, [config, effective]);

  // Shares the draft with the Feed preview tab, which rebuilds Home as these values change.
  useEffect(() => {
    if (!config || mixError) return;
    const id = window.setTimeout(() => writeFeedDraft(buildOverrides()), 300);
    return () => window.clearTimeout(id);
  }, [config, mixError, buildOverrides]);

  const save = useCallback(async () => {
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const overrides = buildOverrides();
      const res = await apiAdmin.putFeedConfig(overrides);
      setStatus(`Saved. ${Object.keys(res.applied).length} override${Object.keys(res.applied).length === 1 ? "" : "s"} active.`);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save feed settings. Try again."));
    } finally {
      setSaving(false);
    }
  }, [buildOverrides, load]);

  const reset = useCallback(async () => {
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await apiAdmin.resetFeedConfig();
      setStatus("Reset to the built-in defaults.");
      await load();
      setTest(null);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't reset feed settings. Try again."));
    } finally {
      setSaving(false);
      setConfirmReset(false);
    }
  }, [load]);

  const runTest = useCallback(async () => {
    setTesting(true);
    setError(null);
    try {
      const overrides = buildOverrides();
      const res = await apiAdmin.testFeedConfig(overrides, 25);
      setTest(res);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't run the test. Try again."));
    } finally {
      setTesting(false);
    }
  }, [buildOverrides]);

  if (!config) {
    return (
      error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton rows={6} label="Loading feed settings" />
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Feed tuning"
        description="Choose what buyers see first on Home. Each setting says what it does and what happens if you raise it. Open Preview feed in a new tab to watch Home change as you edit, then save. Saving rebuilds Home at once."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => setConfirmReset(true)} disabled={saving} className={BTN_TEXT}>
              Reset to defaults
            </button>
            <Link href="/admin/feed-config/preview" target="_blank" rel="noopener" className={BTN_SECONDARY}>
              Preview feed
            </Link>
            <button onClick={runTest} disabled={testing || blocked} className={BTN_SECONDARY}>
              {testing ? "Testing…" : "Test changes"}
            </button>
            <button onClick={save} disabled={saving || changedKeys.length === 0 || blocked} className={BTN_PRIMARY}>
              {saving ? "Saving…" : changedKeys.length ? `Save ${changedKeys.length} change${changedKeys.length === 1 ? "" : "s"}` : "Save changes"}
            </button>
          </div>
        }
      />

      {confirmReset ? (
        <ConfirmDialog
          title="Reset feed settings?"
          message="This removes every saved change and goes back to the built-in defaults. The feed order will be rebuilt. You can't undo this."
          confirmLabel="Reset to defaults"
          destructive
          busy={saving}
          onConfirm={() => void reset()}
          onClose={() => setConfirmReset(false)}
        />
      ) : null}
      {error ? <ErrorState message={error} /> : null}
      {status ? (
        <p className="rounded-lg border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{status}</p>
      ) : null}

      <HowHomeRanks values={values} />

      {/* Applied overrides summary */}
      <section className="rounded-xl border border-border bg-surface shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Currently applied</h2>
            <p className="mt-0.5 text-xs text-muted">
              {Object.keys(config.applied).length === 0
                ? "No overrides. Using the built-in defaults."
                : `${Object.keys(config.applied).length} override${Object.keys(config.applied).length === 1 ? "" : "s"} active.`}
              {config.updated_at ? ` Updated ${new Date(config.updated_at).toLocaleString()}.` : ""}
            </p>
          </div>
        </div>
        {Object.keys(config.applied).length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(config.applied).map(([k, v]) => (
              <span
                key={k}
                title={k}
                className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs"
              >
                {knobLabel(k, values)}: {String(v)}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {/* Home type mix */}
      <section className="rounded-xl border border-border bg-surface shadow-xs p-5">
        <h2 className="text-sm font-semibold">Home type mix</h2>
        <p className="mt-0.5 text-xs text-muted">
          How many cards of each type to aim for in every block of {blockSize || "—"} on Home. When a type runs out,
          the others fill its slots. Saving rebuilds the feed. Buyers see the new mix the next time Home loads.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {MIX_LANES.map(({ key, label }) => {
            const defCount = config ? sharesToCounts(config.defaults as Record<MixKey, number>, blockSize)[key] : 0;
            const isChanged = mix[key] !== String(defCount);
            return (
              <label key={key} className="block">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/80">{label} per block</span>
                  {isChanged ? <span className="text-xs text-[color:var(--warning)]">Changed</span> : null}
                </div>
                <input
                  type="number"
                  min={0}
                  step={1}
                  max={blockSize || undefined}
                  value={mix[key]}
                  onChange={(e) => setMix((prev) => ({ ...prev, [key]: e.target.value }))}
                  className={`mt-1.5 w-full rounded-lg border px-3 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/50 ${
                    isChanged ? "border-amber-500/40 bg-amber-500/[0.04]" : "border-border bg-surface"
                  }`}
                />
                <p className="mt-1 text-[10px] text-muted">
                  Default {defCount} · {blockSize > 0 && !mixError ? `${Math.round((Number(mix[key]) / blockSize) * 100)}%` : "—"}
                </p>
              </label>
            );
          })}
        </div>
        <p className={`mt-3 text-xs ${mixError ? "text-rose-600" : "text-muted"}`}>
          {mixError ?? `${mixTotal} of ${blockSize} cards per block.`}
        </p>
      </section>

      {rangeErrors.length ? (
        <p className="rounded-lg border border-rose-500/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {rangeErrors.length === 1 ? "1 setting is" : `${rangeErrors.length} settings are`} outside the allowed range. Fix the field marked in red to save.
        </p>
      ) : null}

      {/* Editable groups */}
      <div className="space-y-6">
        {KNOB_GROUPS.map((group) => {
          const keys = group.keys.filter((k) => config.overridable_keys.includes(k));
          if (keys.length === 0) return null;
          return (
            <section key={group.title} className="rounded-xl border border-border bg-surface shadow-xs p-5">
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <p className="mt-0.5 text-xs text-muted">{fillKnobText(group.description, values)}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {keys.map((key) => (
                  <FeedKnobField
                    key={key}
                    name={key}
                    value={values[key] ?? ""}
                    defaultValue={config.defaults[key]}
                    bounds={config.bounds?.[key]}
                    values={values}
                    onChange={(v) => setValues((prev) => ({ ...prev, [key]: v }))}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Tester */}
      {test ? (
        <section className="rounded-xl border border-border bg-surface shadow-xs p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Test results</h2>
              <p className="mt-0.5 text-xs text-muted">
                Scored the {test.summary.sample_size} newest live listings with the values on this page. Nothing was saved.
                This test leaves out area, fair turn and scam-risk penalties. Use Preview feed to see the full Home.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <div className="text-muted">
                Average new score: <span className="tabular-nums">{fmt(test.summary.avg_score)}</span>
              </div>
              <div className="text-muted">
                Average current score: <span className="tabular-nums">{fmt(test.summary.avg_baseline)}</span>
              </div>
              <div className="text-muted">
                Change range: <span className="tabular-nums">{fmt(test.summary.min_delta)} → {fmt(test.summary.max_delta)}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-border bg-surface-subtle text-left text-xs font-medium text-muted">
                <tr>
                  <th className="px-3 py-2">Listing</th>
                  <th className="px-3 py-2 text-right">New score</th>
                  <th className="px-3 py-2 text-right">Current score</th>
                  <th className="px-3 py-2 text-right">Change</th>
                  <th className="px-3 py-2">Biggest factors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {test.results.slice(0, 20).map((row) => {
                  const topComps = Object.entries(row.components)
                    .filter(([, v]) => v !== 0)
                    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
                    .slice(0, 3);
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-surface-subtle">
                      <td className="px-3 py-2.5">
                        <p className="truncate font-medium">{row.title || row.id.slice(0, 8)}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">
                        {fmt(row.total)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                        {fmt(row.baseline_total)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right tabular-nums font-semibold ${
                          row.delta > 0
                            ? "text-emerald-600"
                            : row.delta < 0
                              ? "text-rose-600"
                              : "text-muted"
                        }`}
                      >
                        {row.delta > 0 ? "+" : ""}
                        {fmt(row.delta)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {topComps.map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-xs"
                            >
                              {SCORE_PART_LABEL[k] ?? k}: {fmt(v)}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
