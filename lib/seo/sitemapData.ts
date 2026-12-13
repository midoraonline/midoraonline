import "server-only";

import { serverApiFetch } from "@/lib/api/serverFetch";

export type SitemapListing = { id: string; title: string; item_type: string; category: string | null; updated_at: string; image: string | null };
export type SitemapShop = { slug: string; name: string; updated_at: string };
export type SitemapCategory = { category: string; count: number; updated_at: string };

/** Listings per sitemap file (Google allows 50,000; smaller files build faster). */
export const LISTINGS_PER_SITEMAP = 10_000;

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    return await serverApiFetch<T>(path, { anonymous: true });
  } catch {
    return fallback;
  }
}

export const sitemapListings = (page: number) =>
  get<{ items: SitemapListing[]; has_more: boolean }>(`/api/v1/seo/sitemap/listings?page=${page}&limit=${LISTINGS_PER_SITEMAP}`, { items: [], has_more: false });

export const sitemapShops = () => get<{ items: SitemapShop[]; has_more: boolean }>("/api/v1/seo/sitemap/shops?page=1&limit=10000", { items: [], has_more: false });

export const sitemapCategories = () => get<{ items: SitemapCategory[] }>("/api/v1/seo/sitemap/categories", { items: [] });

/** Number of listing sitemap files; one spare so new listings never fall off the end. */
export async function listingSitemapCount(): Promise<number> {
  const { items } = await sitemapCategories();
  const total = items.reduce((sum, c) => sum + (Number(c.count) || 0), 0);
  return Math.max(1, Math.ceil(total / LISTINGS_PER_SITEMAP) + 1);
}
