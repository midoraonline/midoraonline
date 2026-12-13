import type { MetadataRoute } from "next";

import { productPageSlug } from "@/lib/productUrl";
import { absoluteUrl } from "@/lib/seo/site";
import { listingSitemapCount, sitemapListings } from "@/lib/seo/sitemapData";

export const revalidate = 3600;

export async function generateSitemaps() {
  const count = await listingSitemapCount();
  return Array.from({ length: count }, (_, id) => ({ id }));
}

/** Live listings with their main photo, 10,000 per file: /sitemaps/listings/sitemap/{id}.xml */
export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const page = Number(await id) + 1;
  const { items } = await sitemapListings(page);
  return items.map((l) => ({
    url: absoluteUrl(`/products/${productPageSlug(l)}`),
    lastModified: l.updated_at,
    changeFrequency: "weekly",
    priority: 0.7,
    ...(l.image ? { images: [l.image] } : {}),
  }));
}
