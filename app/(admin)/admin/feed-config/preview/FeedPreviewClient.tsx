"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ConfirmDialog from "@/components/ConfirmDialog";
import { BTN_PRIMARY, BTN_SECONDARY, EmptyState, ErrorState, PageHeader, PageSkeleton, Segmented, Select, StatStrip } from "@/components/dashboard/ui";
import { apiAdmin } from "@/lib/api";
import { isCanceledError } from "@/lib/api/base";
import type { FeedPreviewResponse, FeedPreviewSide } from "@/lib/api/admin";
import { ALL_UGANDA, BROWSE_AREAS } from "@/lib/browseArea";
import { readFeedDraft, subscribeFeedDraft, writeFeedDraft } from "@/lib/feedDraft";
import { platformActionMessage } from "@/lib/platformMessages";
import { publicSiteOrigin } from "@/lib/publicSite";
import { homeFeedProductToCard } from "@/lib/homeFeedCards";
import PreviewGrid, { type PreviewCard, type PreviewScores } from "./PreviewGrid";

const PAGE = 20;
const MAX_PAGES = 10;
const DEBOUNCE_MS = 500;
const VIEWS = [
  { value: "draft", label: "With changes" },
  { value: "compare", label: "Side by side" },
  { value: "live", label: "Current Home" },
] as const;
type View = (typeof VIEWS)[number]["value"];
const AREAS = [{ value: ALL_UGANDA, label: "All Uganda" }, ...BROWSE_AREAS];

function cardsOf(pages: FeedPreviewResponse[], pick: (r: FeedPreviewResponse) => FeedPreviewSide): PreviewCard[] {
  const site = publicSiteOrigin();
  return pages.flatMap((r) => pick(r).cards.map((p, i) => ({ card: homeFeedProductToCard(p, site), position: (r.page - 1) * r.limit + i + 1 })));
}

function scoresOf(pages: FeedPreviewResponse[], pick: (r: FeedPreviewResponse) => FeedPreviewSide): PreviewScores {
  return Object.assign({}, ...pages.map((r) => pick(r).scores)) as PreviewScores;
}

function laneLine(pages: FeedPreviewResponse[], pick: (r: FeedPreviewResponse) => FeedPreviewSide): string {
  const sum = { product: 0, service: 0, opportunity: 0 };
  for (const r of pages) for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += pick(r).lanes_on_page[k];
  const have = pages[0] ? pick(pages[0]).available : {};
  return `On screen: ${sum.product} products, ${sum.service} services, ${sum.opportunity} opportunities. Qualifying: ${have.product ?? 0}, ${have.service ?? 0}, ${have.opportunity ?? 0}.`;
}

export default function FeedPreviewClient() {
  // null until loaded: the draft from Feed tuning, or the live settings when there is no draft.
  const [overrides, setOverrides] = useState<Record<string, number> | null>(null);
  const live = useRef<Record<string, number>>({});
  const [area, setArea] = useState<string>(ALL_UGANDA);
  const [view, setView] = useState<View>("compare");
  const [pages, setPages] = useState<FeedPreviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;
    void apiAdmin
      .getFeedConfig()
      .then((c) => (live.current = c.applied))
      .catch(() => undefined)
      .finally(() => alive && setOverrides(readFeedDraft()?.overrides ?? live.current));
    const stop = subscribeFeedDraft((d) => setOverrides(d?.overrides ?? live.current));
    return () => {
      alive = false;
      stop();
    };
  }, []);

  const fetchPage = useCallback(
    async (page: number, replace: boolean) => {
      if (!overrides) return;
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      setError(null);
      try {
        const res = await apiAdmin.previewFeedConfig({ overrides, page, limit: PAGE, area }, ctrl.signal);
        setPages((prev) => (replace ? [res] : [...prev.filter((p) => p.page < page), res]));
      } catch (err) {
        if (!isCanceledError(err)) setError(platformActionMessage(err, "We couldn't build the preview. Try again."));
      } finally {
        if (abort.current === ctrl) setLoading(false);
      }
    },
    [overrides, area],
  );

  // Rebuild from the first block whenever the draft or area changes; debounced while the admin types.
  useEffect(() => {
    const id = window.setTimeout(() => void fetchPage(1, true), DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [fetchPage]);

  const draftCards = useMemo(() => cardsOf(pages, (r) => r.draft), [pages]);
  const liveCards = useMemo(() => cardsOf(pages, (r) => r.current), [pages]);
  const draftScores = useMemo(() => scoresOf(pages, (r) => r.draft), [pages]);
  const liveScores = useMemo(() => scoresOf(pages, (r) => r.current), [pages]);
  const changes = useMemo(() => Object.assign({}, ...pages.map((p) => p.changes)) as FeedPreviewResponse["changes"], [pages]);
  const last = pages.at(-1) ?? null;
  const first = pages[0] ?? null;
  const changed = first ? !first.unchanged : false;
  const count = Object.keys(overrides ?? {}).length;
  const totals = pages.reduce(
    (a, p) => ({ up: a.up + p.summary.moved_up, down: a.down + p.summary.moved_down, added: a.added + p.summary.new_on_page, left: a.left + p.summary.left_page }),
    { up: 0, down: 0, added: 0, left: 0 },
  );

  const save = async () => {
    if (!overrides) return;
    setSaving(true);
    try {
      await apiAdmin.putFeedConfig(overrides);
      live.current = overrides;
      writeFeedDraft(null);
      setStatus("Saved. Buyers see the new order the next time Home loads.");
    } catch (err) {
      setError(platformActionMessage(err, "We couldn't save feed settings. Try again."));
    } finally {
      setSaving(false);
      setConfirm(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Feed preview"
        description="Home as a first-time visitor would see it. Edit settings on Feed tuning in another tab and this page updates by itself. Nothing is saved until you choose Save."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/feed-config" className={BTN_SECONDARY}>Back to Feed tuning</Link>
            <button type="button" className={BTN_PRIMARY} disabled={!changed || saving} onClick={() => setConfirm(true)}>
              {saving ? "Saving…" : "Save these settings"}
            </button>
          </div>
        }
      />
      {confirm ? (
        <ConfirmDialog
          title="Save these feed settings?"
          message={`This replaces the live feed settings with the ${count} on this page and rebuilds Home for every buyer.`}
          confirmLabel="Save settings"
          busy={saving}
          onConfirm={() => void save()}
          onClose={() => setConfirm(false)}
        />
      ) : null}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Segmented options={VIEWS} value={view} onChange={setView} />
        <Select label="Browsing area" className="sm:w-48" options={AREAS.map((a) => ({ value: a.value, label: a.label }))} value={area} onChange={setArea} />
        <p className="text-xs text-muted sm:ml-auto" aria-live="polite">
          {loading ? "Updating preview…" : changed ? "Showing unsaved changes." : "No unsaved changes. Both sides show the live feed."}
        </p>
      </div>

      {status ? <p className="mb-6 rounded-lg border border-success/30 bg-success-subtle px-4 py-3 text-sm text-success">{status}</p> : null}
      {error ? <ErrorState message={error} onRetry={() => void fetchPage(1, true)} /> : null}
      {!first && loading ? <PageSkeleton stats rows={4} label="Building preview" /> : null}

      {first ? (
        <>
          <StatStrip
            items={[
              { label: "Moved up", value: totals.up, hint: `In the first ${draftCards.length} cards` },
              { label: "Moved down", value: totals.down, hint: "Compared with the live feed" },
              { label: "New on screen", value: totals.added, hint: "Not in these places before" },
              { label: "Dropped off", value: totals.left, hint: `Stage ${first.draft.stage} · ${first.draft.eligible} listings qualify` },
            ]}
          />
          {draftCards.length === 0 ? (
            <EmptyState message="No listings qualify with these settings. Lower the quality limits and try again." />
          ) : view === "compare" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <Column title="With changes" hint={laneLine(pages, (r) => r.draft)}>
                <PreviewGrid items={draftCards} scores={draftScores} changes={changes} compact />
              </Column>
              <Column title="Current Home (saved settings)" hint={laneLine(pages, (r) => r.current)}>
                <PreviewGrid items={liveCards} scores={liveScores} compact />
              </Column>
            </div>
          ) : (
            <Column title={view === "draft" ? "With changes" : "Current Home (saved settings)"} hint={laneLine(pages, (r) => (view === "draft" ? r.draft : r.current))}>
              <PreviewGrid items={view === "draft" ? draftCards : liveCards} scores={view === "draft" ? draftScores : liveScores} changes={view === "draft" ? changes : undefined} />
            </Column>
          )}
          {last && last.draft.has_more && last.page < MAX_PAGES ? (
            <div className="mt-6 flex justify-center">
              <button type="button" className={BTN_SECONDARY} disabled={loading} onClick={() => void fetchPage(last.page + 1, false)}>
                {loading ? "Loading…" : `Show the next ${PAGE}`}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Column({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      {children}
    </section>
  );
}
