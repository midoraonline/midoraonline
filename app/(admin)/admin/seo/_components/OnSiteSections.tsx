import type { BuyerRequestRow, SearchCountRow, SeoInsights } from "@/lib/api/adminSeo";
import { formatCount } from "@/components/dashboard/ui";
import InsightsTable, { type Column } from "./InsightsTable";

const SEARCH_COLUMNS: Column<SearchCountRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  { label: "Times", cell: (r) => formatCount(r.count), numeric: true },
];

const REQUEST_COLUMNS: Column<BuyerRequestRow>[] = [
  { label: "What they need", cell: (r) => <span className="font-medium">{r.need}</span> },
  { label: "Times", cell: (r) => formatCount(r.count), numeric: true },
];

/** Searches and requests made on Midora itself. */
export default function OnSiteSections({ onSite }: { onSite: SeoInsights["on_site"] }) {
  return (
    <>
      <InsightsTable
        title="What people search on Midora"
        description="The words people type into the Midora search box, most common first."
        rows={onSite.top_searches}
        columns={SEARCH_COLUMNS}
        rowKey={(r) => r.query}
        empty="No searches on Midora for these days yet."
      />
      <InsightsTable
        title="Searches with no results"
        description="These are things buyers want that nobody is selling. Tell sellers about them, or add categories for them."
        rows={onSite.no_results}
        columns={SEARCH_COLUMNS}
        rowKey={(r) => r.query}
        empty="Every search found something for these days."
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
