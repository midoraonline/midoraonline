import type { MetadataRoute } from "next";

import { absoluteUrl, allCategories, categoryPath } from "@/lib/seo/site";
import { sitemapCategories, sitemapShops } from "@/lib/seo/sitemapData";

export const revalidate = 3600;

const STATIC_PAGES: { path: string; priority: number; changeFrequency: "hourly" | "daily" | "monthly" }[] = [
  { path: "/", priority: 1, changeFrequency: "hourly" },
  { path: "/shops", priority: 0.8, changeFrequency: "daily" },
  { path: "/categories", priority: 0.8, changeFrequency: "daily" },
  { path: "/aboutus", priority: 0.3, changeFrequency: "monthly" },
  { path: "/contactus", priority: 0.3, changeFrequency: "monthly" },
  { path: "/policies", priority: 0.2, changeFrequency: "monthly" },
  { path: "/termsandconditions", priority: 0.2, changeFrequency: "monthly" },
];

/** Main sitemap: fixed pages, category pages that have live listings, and shops. Listings live in /sitemaps/listings. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ items: cats }, { items: shops }] = await Promise.all([sitemapCategories(), sitemapShops()]);
  const live = new Map(cats.map((c) => [c.category.toLowerCase(), c]));
  const categories = allCategories().flatMap((c) => {
    const children = allCategories().filter((k) => k.parent_slug === c.slug);
    const hits = [c, ...children].map((k) => live.get(k.label.toLowerCase())).filter((x) => x !== undefined);
    if (hits.length === 0) return [];
    const newest = hits.map((h) => h.updated_at).sort().at(-1);
    return [{ url: absoluteUrl(categoryPath(c.slug)), lastModified: newest, changeFrequency: "daily" as const, priority: c.parent_slug ? 0.6 : 0.7 }];
  });
  return [
    ...STATIC_PAGES.map((p) => ({ url: absoluteUrl(p.path), changeFrequency: p.changeFrequency, priority: p.priority })),
    ...categories,
    ...shops.map((s) => ({ url: absoluteUrl(`/shops/${s.slug}`), lastModified: s.updated_at, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
