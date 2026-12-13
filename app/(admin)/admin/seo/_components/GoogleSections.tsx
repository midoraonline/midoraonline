import { MousePointerClick, Eye, Percent, ListOrdered } from "lucide-react";

import type { AlmostPageOneRow, GoogleAiQueryRow, GoogleQueryRow, SeoInsights } from "@/lib/api/adminSeo";
import { formatCount, Section, StatStrip } from "@/components/dashboard/ui";
import InsightsTable, { type Column } from "./InsightsTable";
import { formatPlace, formatRate, pagePath } from "./format";

const QUERY_COLUMNS: Column<GoogleQueryRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  { label: "Clicks", cell: (r) => formatCount(r.clicks), numeric: true },
  { label: "Times shown", cell: (r) => formatCount(r.impressions), numeric: true },
  { label: "Click rate", cell: (r) => formatRate(r.ctr), numeric: true },
  { label: "Average place", cell: (r) => formatPlace(r.position), numeric: true },
];

const AI_COLUMNS: Column<GoogleAiQueryRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  { label: "Times shown", cell: (r) => formatCount(r.impressions), numeric: true },
  { label: "Clicks", cell: (r) => formatCount(r.clicks), numeric: true },
  { label: "Click rate", cell: (r) => formatRate(r.ctr), numeric: true },
];

const ALMOST_COLUMNS: Column<AlmostPageOneRow>[] = [
  { label: "Search", cell: (r) => <span className="font-medium">{r.query}</span> },
  {
    label: "Page",
    cell: (r) => (
      <a href={r.page} target="_blank" rel="noopener noreferrer" className="break-all text-accent hover:underline">
        {pagePath(r.page)}
      </a>
    ),
  },
  { label: "Times shown", cell: (r) => formatCount(r.impressions), numeric: true },
  { label: "Average place", cell: (r) => formatPlace(r.position), numeric: true },
];

/** Everything that comes from Google Search Console. */
export default function GoogleSections({ google }: { google: SeoInsights["google"] }) {
  const { totals } = google;
  return (
    <>
      <Section title="On Google" description="How often Midora showed up in Google results, and how many people opened it.">
        <StatStrip
          items={[
            { label: "Clicks", value: formatCount(totals.clicks), hint: "People who opened Midora from Google", icon: MousePointerClick },
            { label: "Times shown", value: formatCount(totals.impressions), hint: "Times Midora appeared in results", icon: Eye },
            { label: "Click rate", value: formatRate(totals.ctr), hint: "Clicks out of times shown", icon: Percent },
            { label: "Average place", value: formatPlace(totals.position), hint: "Place in results. 1 is the top", icon: ListOrdered },
          ]}
        />
      </Section>
      <InsightsTable
        title="What people search on Google"
        description="Searches that showed Midora, with the most clicks first."
        rows={google.top_queries}
        columns={QUERY_COLUMNS}
        rowKey={(r) => r.query}
        empty="No Google searches for these days yet."
      />
      <InsightsTable
        title="Searches where Google's AI answers showed Midora"
        description="Google's AI Overviews and AI Mode give a written answer at the top of the results. These searches linked to Midora in that answer."
        rows={google.ai_queries}
        columns={AI_COLUMNS}
        rowKey={(r) => r.query}
        empty="Google's AI answers haven't shown Midora for these days yet."
      />
      <InsightsTable
        title="Almost on page one"
        description="Searches where we come between place 8 and 20. Improve these listings or pages first: better titles, photos and descriptions can move them to page one."
        rows={google.almost_page_one}
        columns={ALMOST_COLUMNS}
        rowKey={(r) => r.query}
        empty="No searches are close to page one right now."
      />
    </>
  );
}
