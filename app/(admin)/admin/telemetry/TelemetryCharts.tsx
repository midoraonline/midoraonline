"use client";

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { TelemetrySeriesPoint } from "@/lib/api/telemetry";
import { CARD } from "@/components/dashboard/ui";
import { clock, count, ms } from "./format";

const GRID = "var(--border)";
const AXIS = "var(--foreground-muted)";
const TICK = { fontSize: 11, fill: "var(--foreground-muted)" };
const TOOLTIP: React.CSSProperties = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  backgroundColor: "var(--surface-raised)",
  color: "var(--foreground)",
  fontSize: 12,
};

type Props = { series: TelemetrySeriesPoint[]; withDate: boolean };

function Panel({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <figure className={`${CARD} p-4`}>
      <figcaption className="mb-3">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted">{hint}</p>
      </figcaption>
      <div className="h-56 w-full">{children}</div>
    </figure>
  );
}

export function TrafficChart({ series, withDate }: Props) {
  const data = series.map((p) => ({ at: p.at, ok: Math.max(0, p.requests - p.errors), failed: p.errors }));
  return (
    <Panel title="Requests" hint="Each bar is one time slot. Red is requests that failed on our side.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="at" tickFormatter={(v: string) => clock(v)} tick={TICK} stroke={AXIS} minTickGap={32} />
          <YAxis allowDecimals={false} tick={TICK} stroke={AXIS} width={44} />
          <Tooltip
            contentStyle={TOOLTIP}
            cursor={{ fill: "var(--surface-muted)" }}
            labelFormatter={(v: string) => clock(v, withDate)}
            formatter={(v: number, name: string) => [count(v), name === "ok" ? "Answered" : "Failed"]}
          />
          <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v: string) => (v === "ok" ? "Answered" : "Failed")} />
          <Bar dataKey="ok" stackId="r" fill="var(--accent)" />
          <Bar dataKey="failed" stackId="r" fill="var(--error)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Panel>
  );
}

function SpeedChart({ series, withDate, field, title, hint }: Props & { field: "p95_ms" | "db_p95_ms"; title: string; hint: string }) {
  return (
    <Panel title={title} hint={hint}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="at" tickFormatter={(v: string) => clock(v)} tick={TICK} stroke={AXIS} minTickGap={32} />
          <YAxis tickFormatter={(v: number) => ms(v)} tick={TICK} stroke={AXIS} width={56} />
          <Tooltip
            contentStyle={TOOLTIP}
            labelFormatter={(v: string) => clock(v, withDate)}
            formatter={(v: number) => [ms(v), "1 in 20 slower than"]}
          />
          <Line type="monotone" dataKey={field} stroke="var(--accent)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </Panel>
  );
}

export function SpeedCharts(props: Props) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SpeedChart
        {...props}
        field="p95_ms"
        title="Response time"
        hint="19 in 20 requests finished faster than this line."
      />
      <SpeedChart
        {...props}
        field="db_p95_ms"
        title="Database time"
        hint="19 in 20 database queries finished faster than this line."
      />
    </div>
  );
}
