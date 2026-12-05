import type { Metadata } from "next";

import FeedPreviewClient from "./FeedPreviewClient";

export const metadata: Metadata = {
  title: "Feed preview · Midora Admin",
  description: "See how Home changes with draft feed settings before you save them.",
};

export const dynamic = "force-dynamic";

export default function AdminFeedPreviewPage() {
  return <FeedPreviewClient />;
}
