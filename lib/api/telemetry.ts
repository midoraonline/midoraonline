import { apiFetch } from "./base";

export type TelemetryWindow = 60 | 360 | 1440;

export type TelemetryStat = {
  requests: number;
  errors: number;
  client_errors: number;
  avg_ms: number;
  p50_ms: number;
  p95_ms: number;
  p99_ms: number;
  max_ms: number;
};

export type TelemetryRow = TelemetryStat & { key: string };

export type TelemetryEvent = {
  at: string;
  category: "http" | "db" | "db_pool" | "outbound" | "cache";
  key: string;
  duration_ms: number;
  status: number;
  trace_id: string;
  correlation_id: string | null;
  detail: string | null;
};

export type TelemetrySeriesPoint = {
  at: string;
  requests: number;
  errors: number;
  p95_ms: number;
  db_queries: number;
  db_p95_ms: number;
  outbound_errors: number;
};

export type TelemetryReport = {
  generated_at: string;
  window_minutes: number;
  bucket_minutes: number;
  collecting_since: string;
  exporter: { enabled: boolean; target: string | null };
  process: {
    uptime_seconds: number;
    rss_mb: number;
    heap_used_mb: number;
    heap_limit_mb: number;
    event_loop_p99_ms: number;
    event_loop_utilization: number;
    cpu_percent: number;
    node_version: string;
    environment: string;
  };
  http: TelemetryStat & { per_minute: number };
  routes: TelemetryRow[];
  database: TelemetryStat & {
    pool_checkout: TelemetryStat;
    new_connections: TelemetryStat;
    operations: TelemetryRow[];
  };
  outbound: TelemetryRow[];
  cache: TelemetryStat;
  series: TelemetrySeriesPoint[];
  recent_errors: TelemetryEvent[];
  slow_requests: TelemetryEvent[];
  slow_queries: TelemetryEvent[];
};

export function getTelemetry(windowMinutes: TelemetryWindow) {
  return apiFetch<TelemetryReport>(`/api/v1/admin/telemetry?window_minutes=${windowMinutes}`);
}
