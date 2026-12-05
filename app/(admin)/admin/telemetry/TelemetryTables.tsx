"use client";

import { useState } from "react";

import type { TelemetryEvent, TelemetryRow } from "@/lib/api/telemetry";
import { BTN_TEXT, EmptyState, NUM, StatusDot, TABLE_WRAP, TD, TH, THEAD } from "@/components/dashboard/ui";
import { clock, count, ms, pct, speedTone } from "./format";

const PREVIEW = 8;

export function StatTable({ rows, label, empty }: { rows: TelemetryRow[]; label: string; empty: string }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <EmptyState message={empty} />;
  const shown = all ? rows : rows.slice(0, PREVIEW);
  return (
    <div>
      <div className={`${TABLE_WRAP} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-sm">
          <thead className={THEAD}>
            <tr>
              <th className={TH}>{label}</th>
              <th className={`${TH} ${NUM}`}>Count</th>
              <th className={`${TH} ${NUM}`}>Failed</th>
              <th className={`${TH} ${NUM}`}>Usual time</th>
              <th className={`${TH} ${NUM}`}>1 in 20 slower than</th>
              <th className={`${TH} ${NUM}`}>Slowest</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((r) => (
              <tr key={r.key}>
                <td className={`${TD} max-w-[22rem] truncate font-mono text-xs text-foreground`} title={r.key}>
                  {r.key}
                </td>
                <td className={`${TD} ${NUM}`}>{count(r.requests)}</td>
                <td className={`${TD} ${NUM} ${r.errors ? "font-medium text-error" : "text-muted"}`}>
                  {r.errors ? `${count(r.errors)} (${pct(r.errors, r.requests)})` : "0"}
                </td>
                <td className={`${TD} ${NUM}`}>{ms(r.p50_ms)}</td>
                <td className={`${TD} ${NUM}`}>
                  <StatusDot tone={speedTone(r.p95_ms)}>{ms(r.p95_ms)}</StatusDot>
                </td>
                <td className={`${TD} ${NUM} text-muted`}>{ms(r.max_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > PREVIEW ? (
        <button type="button" className={`${BTN_TEXT} mt-2`} onClick={() => setAll((v) => !v)}>
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      ) : null}
    </div>
  );
}

const KIND: Record<TelemetryEvent["category"], string> = {
  http: "Request",
  db: "Database",
  db_pool: "Database",
  outbound: "Outside service",
  cache: "Cache",
};

export function EventList({ events, empty, showSql = false }: { events: TelemetryEvent[]; empty: string; showSql?: boolean }) {
  if (events.length === 0) return <EmptyState message={empty} />;
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
      {events.slice(0, 20).map((e) => (
        <li key={`${e.trace_id}:${e.at}:${e.key}`} className="px-4 py-3 text-sm sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusDot tone={e.status >= 500 || e.category !== "http" ? "bad" : "warn"}>
              {e.status ? e.status : KIND[e.category]}
            </StatusDot>
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground" title={e.key}>
              {e.key}
            </span>
            <span className="tabular-nums text-muted">{ms(e.duration_ms)}</span>
            <time className="text-xs text-muted" dateTime={e.at}>
              {clock(e.at, true)}
            </time>
          </div>
          {showSql && e.detail ? (
            <p className="mt-1.5 line-clamp-2 break-all font-mono text-xs text-muted" title={e.detail}>
              {e.detail}
            </p>
          ) : null}
          <p className="mt-1 text-[11px] text-muted">
            Trace {e.trace_id.slice(0, 16)}
            {e.correlation_id ? ` · Request ID ${e.correlation_id}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
