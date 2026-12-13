import type { MetadataRoute } from "next";

import { absoluteUrl, SITE } from "@/lib/seo/site";
import { listingSitemapCount } from "@/lib/seo/sitemapData";

export const revalidate = 3600;

const PRIVATE = [
  "/admin",
  "/merchant",
  "/customer",
  "/chat",
  "/account",
  "/post-item",
  "/open-shop",
  "/new",
  "/login",
  "/register",
  "/auth/",
  "/check-email",
  "/verify-email",
  "/api/",
  "/shops/*/edit",
  "/shops/*/analytics",
];

/**
 * Every crawler, including AI search (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, PerplexityBot)
 * and AI training bots, may read public pages: we want listings to show up in AI answers.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const listingFiles = await listingSitemapCount();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE }],
    sitemap: [absoluteUrl("/sitemap.xml"), ...Array.from({ length: listingFiles }, (_, i) => absoluteUrl(`/sitemaps/listings/sitemap/${i}.xml`))],
    host: SITE,
  };
}
