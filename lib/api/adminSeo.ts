import { apiFetch } from "./base";

export type SeoRange = 7 | 28 | 90;

export type GoogleTotals = { clicks: number; impressions: number; ctr: number; position: number | null };
export type GoogleQueryRow = { query: string; clicks: number; impressions: number; ctr: number; position: number | null };
export type GoogleAiQueryRow = { query: string; clicks: number; impressions: number; ctr: number };
export type AlmostPageOneRow = { query: string; impressions: number; position: number | null; page: string };
export type GooglePageRow = { page: string; clicks: number; impressions: number; position: number | null };
export type SearchCountRow = { query: string; count: number };
/** A search the words didn't match: how often related listings were shown instead, and how often nothing showed. */
export type SearchMissRow = SearchCountRow & { related_shown: number; empty: number };
export type BuyerRequestRow = { need: string; count: number };

export type SeoInsights = {
  google: {
    connected: boolean;
    site: string | null;
    last_synced_at: string | null;
    totals: GoogleTotals;
    top_queries: GoogleQueryRow[];
    ai_queries: GoogleAiQueryRow[];
    almost_page_one: AlmostPageOneRow[];
    top_pages: GooglePageRow[];
  };
  on_site: {
    summary?: { searches: number; no_direct_match: number; empty: number };
    top_searches: SearchCountRow[];
    no_direct_match?: SearchMissRow[];
    requests: BuyerRequestRow[];
  };
};

export function getSeoInsights(days: SeoRange) {
  return apiFetch<SeoInsights>(`/api/v1/admin/seo/insights?days=${days}`);
}

/** Pulls the last few days from Google Search Console now. Large pulls can take a minute. */
export function syncSearchConsole(days = 5) {
  return apiFetch<{ ok: boolean; rows: number }>(`/api/v1/admin/seo/sync?days=${days}`, { method: "POST", timeoutMs: 120_000 });
}
