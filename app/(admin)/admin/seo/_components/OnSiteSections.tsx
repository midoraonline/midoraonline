import type { BuyerRequestRow, SearchCountRow, SearchMissRow, SeoInsights } from "@/lib/api/adminSeo";
import { formatCount, StatStrip } from "@/components/dashboard/ui";
import InsightsTable, { type Column } from "./InsightsTable";

const SEARCH_COLUMNS: Column<SearchCountRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  { label: "Times", cell: (r) => formatCount(r.count), numeric: true },
];

const MISS_COLUMNS: Column<SearchMissRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  { label: "Times", cell: (r) => formatCount(r.count), numeric: true },
  { label: "Showed similar", cell: (r) => formatCount(r.related_shown), numeric: true },
  { label: "Showed nothing", cell: (r) => formatCount(r.empty), numeric: true },
];

const REQUEST_COLUMNS: Column<BuyerRequestRow>[] = [
  { label: "What they need", cell: (r) => <span className="font-medium">{r.need}</span> },
  { label: "Times", cell: (r) => formatCount(r.count), numeric: true },
];

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—");

/** Searches and requests made on Midora itself. */
export default function OnSiteSections({ onSite }: { onSite: SeoInsights["on_site"] }) {
  const s = onSite.summary;
  return (
    <>
      {s ? (
        <StatStrip
          items={[
            { label: "Searches on Midora", value: formatCount(s.searches), hint: "First page of each search" },
            { label: "No direct match", value: pct(s.no_direct_match, s.searches), hint: `${formatCount(s.no_direct_match)} searches the words didn't match` },
            { label: "Showed nothing", value: pct(s.empty, s.searches), hint: `${formatCount(s.empty)} searches with an empty page` },
          ]}
        />
      ) : null}
      <InsightsTable
        title="What people search on Midora"
        description="The words people type into the Midora search box, most common first."
        rows={onSite.top_searches}
        columns={SEARCH_COLUMNS}
        rowKey={(r) => r.query}
        empty="No searches on Midora for these days yet."
      />
      <InsightsTable
        title="Searches with no direct match"
        description="No listing matched these words. Midora usually still shows similar listings, so buyers see something, but nobody is selling exactly this. Tell sellers about them, or add categories for them."
        rows={onSite.no_direct_match ?? []}
        columns={MISS_COLUMNS}
        rowKey={(r) => r.query}
        empty="Every search matched a listing directly for these days."
      />
      <InsightsTable
        title="What buyers asked for"
        description="Buyers told us what they need when they couldn't find it."
        rows={onSite.requests}
        columns={REQUEST_COLUMNS}
        rowKey={(r) => r.need}
        empty="No buyer requests for these days yet."
      />
    </>
  );
}
