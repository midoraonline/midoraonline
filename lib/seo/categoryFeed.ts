import "server-only";
import { cache } from "react";

import type { ProductCardData } from "@/components/productcard";
import type { HomeFeedResponse } from "@/lib/api/products";
import { serverApiFetch } from "@/lib/api/serverFetch";
import { homeFeedProductToCard } from "@/lib/productCardMap";
import { SITE } from "@/lib/seo/site";

export const CATEGORY_PAGE_SIZE = 40;

export type CategoryPage = { products: ProductCardData[]; total: number; hasMore: boolean };

/** Same listings for every visitor (no session or area), so search engines and buyers see one page. */
export const loadCategoryPage = cache(async (label: string, page: number): Promise<CategoryPage> => {
  const params = new URLSearchParams({ category: label, page: String(page), limit: String(CATEGORY_PAGE_SIZE) });
  try {
    const data = await serverApiFetch<HomeFeedResponse>(`/api/v1/feed/home?${params}`, { anonymous: true });
    const rows = data.algorithm ?? [];
    return { products: rows.map((p) => homeFeedProductToCard(p, SITE)), total: Number(data.total) || rows.length, hasMore: Boolean(data.has_more) };
  } catch {
    return { products: [], total: 0, hasMore: false };
  }
});
