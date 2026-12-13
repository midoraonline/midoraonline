import { BRAND_NAME } from "@/lib/brand";
import { buildCanonicalCategoryItems, type CategoryFlatItem } from "@/lib/categories";
import { publicSiteOrigin } from "@/lib/publicSite";

export const SITE = publicSiteOrigin();
export const SITE_NAME = BRAND_NAME;
export const SITE_LOGO = `${SITE}/logo.png`;

export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE}${path.startsWith("/") ? path : `/${path}`}`);

const CATEGORY_ITEMS = buildCanonicalCategoryItems();

export const categoryPath = (slug: string) => `/categories/${slug}`;

export function categoryBySlug(slug: string): CategoryFlatItem | null {
  return CATEGORY_ITEMS.find((c) => c.slug === slug) ?? null;
}

/** Category landing page for a listing's stored category label (parent or subcategory). */
export function categoryByLabel(label: string | null | undefined): CategoryFlatItem | null {
  const want = label?.trim().toLowerCase();
  if (!want) return null;
  return CATEGORY_ITEMS.find((c) => c.label.toLowerCase() === want) ?? null;
}

export const categoryChildren = (parentSlug: string) => CATEGORY_ITEMS.filter((c) => c.parent_slug === parentSlug);
export const categoryParents = () => CATEGORY_ITEMS.filter((c) => !c.parent_slug);
export const allCategories = () => CATEGORY_ITEMS;

/** One plain sentence (≤ 160 chars) for a meta description. */
export function metaDescription(text: string | null | undefined, fallback: string): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= 160) return clean;
  const cut = clean.slice(0, 157);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 120))}…`;
}

/** Robots for pages that must never be indexed (accounts, dashboards, search results). */
export const NOINDEX = { index: false, follow: true } as const;
