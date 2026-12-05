"use client";

import { useState } from "react";
import useSWR from "swr";
import { Activity, AlertTriangle, Clock, Cpu, Database, Gauge, MemoryStick, Timer } from "lucide-react";

import { getTelemetry, type TelemetryReport, type TelemetryWindow } from "@/lib/api/telemetry";
import { platformActionMessage } from "@/lib/platformMessages";
import { BTN_TEXT, ErrorState, PageHeader, PageSkeleton, Section, Segmented, StatStrip } from "@/components/dashboard/ui";
import { SpeedCharts, TrafficChart } from "./TelemetryCharts";
import { EventList, StatTable } from "./TelemetryTables";
import { clock, count, duration, ms, pct } from "./format";

const WINDOWS = [
  { value: "60", label: "1 hour" },
  { value: "360", label: "6 hours" },
  { value: "1440", label: "24 hours" },
] as const;

const REFRESH_MS = 30_000;

export default function TelemetryClient() {
  const [window_, setWindow] = useState<TelemetryWindow>(60);
  const { data, error, isLoading, isValidating, mutate } = useSWR(["admin-telemetry", window_], () => getTelemetry(window_), {
    refreshInterval: REFRESH_MS,
    keepPreviousData: true,
  });

  return (
    <div>
      <PageHeader
        title="API health"
        description="How fast the API answers, what is failing, and how the database and outside services are doing. Updates every 30 seconds."
        action={
          <div className="flex items-center gap-3">
            <Segmented options={WINDOWS} value={String(window_) as (typeof WINDOWS)[number]["value"]} onChange={(v) => setWindow(Number(v) as TelemetryWindow)} />
            <button type="button" className={BTN_TEXT} onClick={() => void mutate()} disabled={isValidating}>
              {isValidating ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        }
      />
      {error ? <ErrorState message={platformActionMessage(error, "We couldn't load API health. Try again.")} onRetry={() => void mutate()} /> : null}
      {!data && isLoading ? <PageSkeleton stats rows={4} label="Loading API health" /> : null}
      {data ? <Report data={data} /> : null}
    </div>
  );
}

function Report({ data }: { data: TelemetryReport }) {
  const { http, database: db, process: proc } = data;
  const withDate = data.window_minutes > 360;
  const failRate = http.requests ? http.errors / http.requests : 0;

  return (
    <>
      <StatStrip
        items={[
          { label: "Requests", icon: Activity, value: count(http.requests), hint: `About ${count(Math.round(http.per_minute))} a minute` },
          {
            label: "Failed on our side",
            icon: AlertTriangle,
            value: <span className={failRate > 0.01 ? "text-error" : undefined}>{pct(http.errors, http.requests)}</span>,
            hint: `${count(http.errors)} failed · ${count(http.client_errors)} turned away (bad input, not signed in)`,
          },
          { label: "Response time", icon: Timer, value: ms(http.p50_ms), hint: `1 in 20 slower than ${ms(http.p95_ms)}` },
          { label: "Database time", icon: Database, value: ms(db.p50_ms), hint: `${count(db.requests)} queries · 1 in 20 slower than ${ms(db.p95_ms)}` },
        ]}
      />

      <Section title="Traffic">
        <div className="grid gap-4">
          <TrafficChart series={data.series} withDate={withDate} />
          <SpeedCharts series={data.series} withDate={withDate} />
        </div>
      </Section>

      <Section title="Failed requests" description="Newest first. Share the request ID with whoever checks the server logs.">
        <EventList events={data.recent_errors} empty="Nothing has failed in this period." />
      </Section>

      <Section title="Endpoints" description="Busiest first. A red or amber time means people are waiting too long on that page or action.">
        <StatTable rows={data.routes} label="Endpoint" empty="No requests in this period yet." />
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Slow requests" description="Requests that took 1.5 seconds or longer.">
          <EventList events={data.slow_requests} empty="No slow requests in this period." />
        </Section>
        <Section title="Slow database queries" description="Queries that took 300 ms or longer. Values are removed.">
          <EventList events={data.slow_queries} empty="No slow queries in this period." showSql />
        </Section>
      </div>

      <Section title="Database" description="Queries grouped by action and table. Waiting for a connection means the pool is too busy.">
        <StatStrip
          items={[
            { label: "Waiting for a connection", icon: Clock, value: ms(db.pool_checkout.p95_ms), hint: `1 in 20 waits · ${count(db.pool_checkout.requests)} checkouts` },
            { label: "New connections", icon: Database, value: count(db.new_connections.requests), hint: db.new_connections.requests ? `Usually take ${ms(db.new_connections.p50_ms)}` : "None opened" },
            { label: "Failed queries", icon: AlertTriangle, value: count(db.errors), hint: `${pct(db.errors, db.requests)} of queries` },
            { label: "Cache calls", icon: Gauge, value: count(data.cache.requests), hint: data.cache.requests ? `Usually ${ms(data.cache.p50_ms)}` : "Redis not in use" },
          ]}
        />
        <StatTable rows={db.operations} label="Query" empty="No database queries in this period." />
      </Section>

      <Section title="Outside services" description="Calls to Pesapal, WhatsApp, Gemini, UploadThing and others, grouped by address.">
        <StatTable rows={data.outbound} label="Service" empty="No calls to outside services in this period." />
      </Section>

      <Section title="Server">
        <StatStrip
          items={[
            { label: "Memory", icon: MemoryStick, value: `${Math.round(proc.heap_used_mb)} MB`, hint: `Of ${Math.round(proc.heap_limit_mb)} MB allowed · ${Math.round(proc.rss_mb)} MB total` },
            { label: "Processor", icon: Cpu, value: `${proc.cpu_percent}%`, hint: `Busy ${pct(proc.event_loop_utilization, 1)} of the last minute` },
            { label: "Event loop delay", icon: Gauge, value: ms(proc.event_loop_p99_ms), hint: "Under 50 ms is healthy" },
            { label: "Running for", icon: Clock, value: duration(proc.uptime_seconds), hint: `Node ${proc.node_version} · ${proc.environment}` },
          ]}
        />
        <p className="text-xs text-muted">
          Collecting since {clock(data.collecting_since, true)} · Updated {clock(data.generated_at)} ·{" "}
          {data.exporter.enabled ? `Traces also sent to ${data.exporter.target}` : "Traces kept on this server only"}
        </p>
      </Section>
    </>
  );
}
