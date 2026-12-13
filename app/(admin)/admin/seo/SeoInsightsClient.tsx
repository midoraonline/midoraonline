"use client";

import { useCallback, useEffect, useState } from "react";

import { getSeoInsights, syncSearchConsole, type SeoInsights, type SeoRange } from "@/lib/api/adminSeo";
import { platformActionMessage } from "@/lib/platformMessages";
import { BTN_PRIMARY, ErrorState, PageHeader, PageSkeleton, relativeTime, Segmented } from "@/components/dashboard/ui";
import GoogleSections from "./_components/GoogleSections";
import OnSiteSections from "./_components/OnSiteSections";
import SetupCard from "./_components/SetupCard";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "28", label: "28 days" },
  { value: "90", label: "90 days" },
] as const;

export default function SeoInsightsClient() {
  const [days, setDays] = useState<SeoRange>(28);
  const [data, setData] = useState<SeoInsights | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async (range: SeoRange) => {
    setError(null);
    try {
      setData(await getSeoInsights(range));
    } catch (err) {
      setError(platformActionMessage(err, "We couldn't load search insights. Try again."));
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [days, load]);

  const sync = useCallback(async () => {
    setSyncing(true);
    setStatus(null);
    setError(null);
    try {
      const res = await syncSearchConsole();
      setStatus(`Synced. We got ${res.rows.toLocaleString("en-UG")} rows from Google.`);
      await load(days);
    } catch (err) {
      setError(platformActionMessage(err, "We couldn't get data from Google. Check the Search Console setup, then try again."));
    } finally {
      setSyncing(false);
    }
  }, [days, load]);

  if (!data) {
    return error ? <ErrorState message={error} onRetry={() => void load(days)} /> : <PageSkeleton stats rows={6} label="Loading search insights" />;
  }

  const { google } = data;
  const synced = google.last_synced_at ? `Last synced with Google ${relativeTime(google.last_synced_at)}.` : "Not synced with Google yet.";

  return (
    <div>
      <PageHeader
        title="Search insights"
        description={`What people search for on Google and on Midora. ${google.connected ? synced : ""}`.trim()}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Segmented options={RANGES} value={String(days) as (typeof RANGES)[number]["value"]} onChange={(v) => setDays(Number(v) as SeoRange)} />
            <button type="button" onClick={() => void sync()} disabled={syncing} className={BTN_PRIMARY}>
              {syncing ? "Syncing…" : "Sync now"}
            </button>
          </div>
        }
      />

      {error ? <ErrorState message={error} /> : null}
      {status ? (
        <p role="status" className="mb-6 rounded-lg border border-success/30 bg-success-subtle px-4 py-3 text-sm text-success">
          {status}
        </p>
      ) : null}

      {google.connected ? <GoogleSections google={google} /> : <SetupCard />}
      <OnSiteSections onSite={data.on_site} />
    </div>
  );
}
