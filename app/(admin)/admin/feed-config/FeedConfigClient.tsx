"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { apiAdmin } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api/base";
import type { FeedConfigResponse } from "@/lib/api/admin";
import ConfirmDialog from "@/components/ConfirmDialog";
import { writeFeedDraft } from "@/lib/feedDraft";
import { buildOverrides, readControls, type FeedControls } from "@/lib/feedControls";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_TEXT, ErrorState, PageHeader, PageSkeleton } from "@/components/dashboard/ui";
import FeedSlider from "./_components/FeedSlider";
import HomeMixControl from "./_components/HomeMixControl";
import HowHomeRanks from "./_components/HowHomeRanks";
import QualityExplainer from "./_components/QualityExplainer";
import { AI_SHARE_STOPS, BALANCE_STOPS, DISCOVERY_STOPS, NEARBY_STOPS, REORDER_STOPS } from "./_components/controlCopy";

const sameOverrides = (a: Record<string, number>, b: Record<string, number>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

function Group({ title, help, children }: { title: string; help: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{help}</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">{children}</div>
    </section>
  );
}

export default function FeedConfigClient() {
  const [config, setConfig] = useState<FeedConfigResponse | null>(null);
  const [controls, setControls] = useState<FeedControls | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await apiAdmin.getFeedConfig();
      setConfig(res);
      setControls(readControls({ ...res.defaults, ...res.applied }, res.defaults));
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't load feed settings. Try again."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const d = config?.defaults;
  const defaults = useMemo(() => (d ? readControls(d, d) : null), [d]);
  const overrides = useMemo(
    () => (config && controls ? buildOverrides(controls, config.defaults, config.applied) : {}),
    [config, controls],
  );
  const dirty = config ? !sameOverrides(overrides, config.applied) : false;

  // Shares the draft with the Preview feed tab, which rebuilds Home as these values change.
  useEffect(() => {
    if (!config) return;
    const id = window.setTimeout(() => writeFeedDraft(dirty ? overrides : null), 300);
    return () => window.clearTimeout(id);
  }, [config, overrides, dirty]);

  async function save() {
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await apiAdmin.putFeedConfig(overrides);
      writeFeedDraft(null);
      setStatus("Saved. Buyers see the new order the next time Home loads.");
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save feed settings. Try again."));
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      await apiAdmin.resetFeedConfig();
      writeFeedDraft(null);
      setStatus("Back to the built-in settings.");
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't reset feed settings. Try again."));
    } finally {
      setSaving(false);
      setConfirmReset(false);
    }
  }

  if (!config || !controls || !defaults || !d) {
    return error ? <ErrorState message={error} onRetry={() => void load()} /> : <PageSkeleton rows={6} label="Loading feed settings" />;
  }

  const set = (patch: Partial<FeedControls>) => setControls((c) => (c ? { ...c, ...patch } : c));
  // Hidden settings keep their saved values, so the wording reads them live.
  const t = { ...d, ...config.applied };
  const block = Math.trunc(t.BLOCK_SIZE) || 20;
  const paidStage = Math.trunc(t.PAID_MIN_STAGE);
  const paidFrom = paidStage >= 1 && paidStage <= 6 ? t[`STAGE_${paidStage}_MIN`] : null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Feed tuning"
        description="Choose what buyers see first on Home. Open Preview feed in another tab to watch Home change as you move the sliders, then save."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => setConfirmReset(true)} disabled={saving} className={BTN_TEXT}>
              Reset all
            </button>
            <Link href="/admin/feed-config/preview" target="_blank" rel="noopener" className={BTN_SECONDARY}>
              Preview feed
            </Link>
            <button onClick={() => void save()} disabled={saving || !dirty} className={BTN_PRIMARY}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        }
      />

      {confirmReset ? (
        <ConfirmDialog
          title="Reset feed settings?"
          message="This goes back to the built-in settings, including ones not shown on this page, and rebuilds Home. You can't undo this."
          confirmLabel="Reset all"
          destructive
          busy={saving}
          onConfirm={() => void reset()}
          onClose={() => setConfirmReset(false)}
        />
      ) : null}
      {error ? <ErrorState message={error} /> : null}
      {status ? <p className="rounded-lg border border-success/30 bg-success-subtle px-4 py-3 text-sm text-success">{status}</p> : null}
      {dirty ? (
        <p className="rounded-lg border border-warning/30 bg-warning-subtle px-4 py-3 text-sm text-foreground" role="status">
          You have unsaved changes. Buyers still see the saved settings until you tap Save changes.
        </p>
      ) : null}

      <HowHomeRanks />
      <QualityExplainer t={t} />

      <Group title="What comes first" help="How each listing's score is made.">
        <FeedSlider
          title="Newer posts or more complete listings"
          help="Should Home favour what was just posted, or listings with good photos, a price and a place?"
          value={controls.balance}
          defaultValue={defaults.balance}
          onChange={(balance) => set({ balance })}
          stops={BALANCE_STOPS}
        />
        <FeedSlider
          title="Discovery: give good new listings a place"
          help={`Saves a card in every ${block} for a listing that is at least ${t.DISCOVERY_MIN_QUALITY} quality and has fewer than ${t.DISCOVERY_MAX_IMPRESSIONS} views. Each buyer gets a different one.`}
          value={controls.discovery}
          defaultValue={defaults.discovery}
          onChange={(discovery) => set({ discovery })}
          stops={DISCOVERY_STOPS}
        />
        <FeedSlider
          title="How much the AI check counts"
          help="After a listing goes live, AI checks that the photos match the title and the description is clear. This sets how much that counts in its quality."
          value={controls.aiShare}
          defaultValue={defaults.aiShare}
          onChange={(aiShare) => set({ aiShare })}
          stops={AI_SHARE_STOPS}
        />
        <FeedSlider
          title="Show what's near the buyer"
          help={`When a buyer picks an area, like Kampala or Mbarara. Used once ${t.MVP_MID_MIN} listings are live. From ${t.MVP_LATE_MIN}, Home also shows their area first, then nearby, then the rest of Uganda.`}
          value={controls.nearby}
          defaultValue={defaults.nearby}
          onChange={(nearby) => set({ nearby })}
          stops={NEARBY_STOPS}
        />
      </Group>

      <Group title="How Home is laid out" help={`Home is filled in groups of ${block} cards.`}>
        <HomeMixControl
          block={block}
          services={controls.services}
          jobs={controls.jobs}
          defaults={{ services: defaults.services, jobs: defaults.jobs }}
          onChange={(mix) => set(mix)}
        />
        <FeedSlider
          title="Most cards from one seller"
          help={`Stops one big seller filling Home. Counted in every ${block} cards.`}
          value={controls.sellerCap}
          defaultValue={defaults.sellerCap}
          onChange={(sellerCap) => set({ sellerCap })}
          range={{
            min: 1,
            max: 6,
            ends: ["1 per seller", "6 per seller"],
            say: (v) =>
              v <= 2
                ? `At most ${v} from one seller in every ${block}. Buyers see many different sellers.`
                : `Up to ${v} from one seller in every ${block}. Big sellers show more, small sellers less.`,
          }}
        />
      </Group>

      <Group title="Refreshing Home" help="How often each buyer gets a new order. A buyer scrolling never sees the order change under them.">
        <FeedSlider
          title="Reorder Home every"
          help="When a buyer opens Home after this long, listings and sponsored listings are picked and ordered again. Buyers can also tap Refresh."
          value={controls.reorderMinutes}
          defaultValue={defaults.reorderMinutes}
          onChange={(reorderMinutes) => set({ reorderMinutes })}
          stops={REORDER_STOPS}
        />
      </Group>

      <Group
        title="Paid places"
        help={
          paidFrom === null
            ? "Where paid listings show. Boosted spots are switched off for now."
            : `Boosted listings take a spot in every ${block} cards once ${paidFrom.toLocaleString()} listings are live.`
        }
      >
        <FeedSlider
          title="Boosted listing spot"
          help="Card number for a listing a seller paid to boost."
          value={controls.boostedSpot}
          defaultValue={defaults.boostedSpot}
          onChange={(boostedSpot) => set({ boostedSpot })}
          range={{ min: 1, max: block, ends: ["Card 1 (top)", `Card ${block}`], say: (v) => `Card ${v} of every ${block}.` }}
        />
        <FeedSlider
          title="Sponsored row"
          help={`Sponsored listings slide sideways in one row above Home. The row shows once ${t.SPONSORED_ROW_MIN} or more are live; if there are more than fit, they take turns.`}
          value={controls.sponsoredRowSize}
          defaultValue={defaults.sponsoredRowSize}
          onChange={(sponsoredRowSize) => set({ sponsoredRowSize })}
          range={{
            min: 3,
            max: 20,
            ends: ["3 listings", "20 listings"],
            say: (v) => `Up to ${v} sponsored listings in the row. Phones show about 2 at a time; buyers swipe for the rest.`,
          }}
        />
      </Group>
    </div>
  );
}
