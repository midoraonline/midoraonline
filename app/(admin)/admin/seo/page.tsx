import type { Metadata } from "next";

import SeoInsightsClient from "./SeoInsightsClient";

export const metadata: Metadata = {
  title: "Search insights · Admin",
  description: "What people search for on Google and on Midora, and which searches find nothing.",
};

export const dynamic = "force-dynamic";

export default function AdminSeoPage() {
  return <SeoInsightsClient />;
}
