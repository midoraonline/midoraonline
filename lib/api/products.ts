import type { BoostInfo } from "@/lib/boostInfo";
import { currentBrowseArea } from "@/lib/browseArea";
import { feedBustParam } from "@/lib/feedFreshness";
import type { CardCta, ListingIntent } from "@/lib/listingIntent";
import { apiFetch } from "./base";
import { appendCatalogParams, type CatalogQuery } from "./catalogFilters";

/** Stay under the API platform limit so a killed request can still be confirmed. */
export const LISTING_SAVE_TIMEOUT_MS = 55_000;

function productBase(productId: string) {
  return `/api/v1/products/${encodeURIComponent(productId)}`;
}

export type ItemType = "product" | "service" | "property" | "job" | "opportunity";

export type ProductStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "hidden"
  | "rejected"
  | "expired"
  | "sold"
  | "unavailable"
  | "filled"
  | "closed";

export type Product = CardIntentFields & {
  id: string;
  shop_id: string;
  card_status?: CardStatus | null;
  reposted?: boolean;
  item_type?: ItemType | null;
  title: string;
  description?: string | null;
  price_ugx?: number | null;
  price?: number | null;
  discount_price?: number | null;
  discount_expires_at?: string | null;
  stock_quantity?: number | null;
  image_urls?: string[] | string | null;
  image_url?: string | null;
  category?: string | null;
  tags?: string[] | null;
  is_published?: boolean | null;
  status?: ProductStatus | null;
  listing_score?: number | null;
  location_name?: string | null;
  listing_meta?: Record<string, unknown> | null;
  view_count?: number | null;
  like_count?: number | null;
  viewer_liked?: boolean | null;
  whatsapp_clicks?: number | null;
  impressions?: number | null;
  reach?: number | null;
  messages?: number | null;
  review_notes?: string | null;
  reviewed_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  boosted?: boolean;
  is_boosted?: boolean;
  boost_ends_at?: string | null;
  boost?: BoostInfo | null;
  average_rating?: number | null;
  review_count?: number | null;
  is_negotiable?: boolean | null;
  is_online?: boolean | null;
  ai_seo_tags?: string | null;
  ai_generated_desc?: boolean | null;
  shop?: {
    id: string;
    name: string;
    slug: string | null;
    logo_url?: string | null;
    owner_id?: string | null;
    whatsapp_number?: string | null;
    is_active: boolean;
    category?: string | null;
    trust_score: number;
    trust_badges?: string[];
    available_now: boolean;
    location?: string | null;
    created_at?: string | null;
    last_seen_at?: string | null;
    owner_phone_verified?: boolean;
    is_personal?: boolean | null;
    seller_name?: string | null;
    joined_at?: string | null;
    last_active_at?: string | null;
  } | null;
};

export type Paginated<T> = {
  items: T[];
  total?: number;
  page?: number;
  page_size?: number;
  limit?: number;
  total_pages?: number;
};

export type CreateProductRequest = {
  title: string;
  description?: string;
  price_ugx?: number;
  discount_price?: number | null;
  discount_expires_at?: string | null;
  /** Null clears stock on PATCH. */
  stock_quantity?: number | null;
  category?: string;
  item_type?: ItemType;
  image_urls?: string[] | string;
  is_published?: boolean;
  is_negotiable?: boolean;
  location_name?: string;
  /** True when the seller chose Online. No coordinates are sent with it. */
  is_online?: boolean;
  listing_meta?: Record<string, unknown>;
  status?: ProductStatus;
};

function normalizeImageUrlsForApi(value: CreateProductRequest["image_urls"]): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  const arr = Array.isArray(value) ? value : [value];
  const urls = arr.map((u) => String(u).trim()).filter(Boolean);
  return urls.length ? urls : undefined;
}

function buildCreatePayload(body: CreateProductRequest): Record<string, unknown> {
  const o: Record<string, unknown> = {
    title: body.title,
    price_ugx:
      body.price_ugx !== undefined && body.price_ugx !== null && !Number.isNaN(body.price_ugx)
        ? body.price_ugx
        : 0,
  };
  if (body.description !== undefined && body.description !== "") o.description = body.description;
  if (body.discount_price !== undefined) {
    o.discount_price = body.discount_price;
  }
  if (body.discount_expires_at !== undefined) {
    o.discount_expires_at = body.discount_expires_at;
  }
  if (body.stock_quantity !== undefined && body.stock_quantity !== null && !Number.isNaN(body.stock_quantity)) {
    o.stock_quantity = body.stock_quantity;
  }
  if (body.category !== undefined && body.category !== "") o.category = body.category;
  if (body.item_type !== undefined) o.item_type = body.item_type;
  if (body.is_published !== undefined) o.is_published = body.is_published;
  if (body.is_negotiable !== undefined) o.is_negotiable = body.is_negotiable;
  if (body.location_name !== undefined && body.location_name !== "") o.location_name = body.location_name;
  if (body.is_online !== undefined) o.is_online = body.is_online;
  if (body.listing_meta !== undefined) o.listing_meta = body.listing_meta;
  const imgs = normalizeImageUrlsForApi(body.image_urls);
  if (imgs?.length) o.image_urls = imgs;
  return o;
}

function buildPatchPayload(body: Partial<CreateProductRequest>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (body.title !== undefined) o.title = body.title;
  if (body.description !== undefined) o.description = body.description;
  if (body.price_ugx !== undefined) o.price_ugx = body.price_ugx;
  if (body.discount_price !== undefined) o.discount_price = body.discount_price;
  if (body.discount_expires_at !== undefined) o.discount_expires_at = body.discount_expires_at;
  if (body.stock_quantity !== undefined) o.stock_quantity = body.stock_quantity;
  if (body.category !== undefined) o.category = body.category;
  if (body.item_type !== undefined) o.item_type = body.item_type;
  if (body.is_published !== undefined) o.is_published = body.is_published;
  if (body.is_negotiable !== undefined) o.is_negotiable = body.is_negotiable;
  if (body.location_name !== undefined) o.location_name = body.location_name;
  if (body.is_online !== undefined) o.is_online = body.is_online;
  if (body.listing_meta !== undefined) o.listing_meta = body.listing_meta;
  if (body.status !== undefined) o.status = body.status;
  if (body.image_urls !== undefined) {
    o.image_urls = normalizeImageUrlsForApi(body.image_urls) ?? [];
  }
  return o;
}

export function productPriceUgx(p: Product): number {
  const discountPrice = p.discount_price ?? null;
  const originalPrice = p.price_ugx ?? p.price;
  const basePrice = typeof originalPrice === "number" && !Number.isNaN(originalPrice) ? originalPrice : 0;
  if (discountPrice !== null && typeof discountPrice === "number" && !Number.isNaN(discountPrice) && discountPrice < basePrice) {
    return discountPrice;
  }
  return basePrice;
}

export function productOriginalPriceUgx(p: Product): number {
  const n = p.price_ugx ?? p.price;
  return typeof n === "number" && !Number.isNaN(n) ? n : 0;
}

export function productIsDiscounted(p: Product): boolean {
  const dp = p.discount_price;
  if (dp == null) return false;
  const op = productOriginalPriceUgx(p);
  return typeof dp === "number" && !Number.isNaN(dp) && dp > 0 && dp < op;
}

export function productDiscountPercent(p: Product): number {
  if (!productIsDiscounted(p)) return 0;
  const op = productOriginalPriceUgx(p);
  const dp = p.discount_price!;
  return Math.round((1 - dp / op) * 100);
}

function parseProductImageUrls(p: Product): string[] {
  const raw = p.image_urls;
  const fallback = p.image_url ? [String(p.image_url)] : [];
  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return fallback;
    if (s.startsWith("[")) {
      try {
        const parsed = JSON.parse(s) as unknown;
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch {
        /* fall through */
      }
    }
    return s.split(/[;,]/).map((x) => x.trim()).filter(Boolean);
  }
  if (Array.isArray(raw)) {
    const urls = raw.map(String).filter(Boolean);
    return urls.length ? urls : fallback;
  }
  return fallback;
}

export function productImageUrls(p: Product): string[] {
  return parseProductImageUrls(p);
}

export function productPrimaryImage(p: Product): string | undefined {
  return parseProductImageUrls(p).find((u) => !isVideoUrl(u));
}

export function isVideoUrl(url: string): boolean {
  if (!url) return false;
  // Fragment set when saving productVideo uploads (UploadThing URLs often lack extensions).
  if (/#midora-video\b/i.test(url)) return true;
  if (/[?&]midora_media=video\b/i.test(url)) return true;
  const clean = url.split(/[?#]/, 1)[0] ?? url;
  return /\.(mp4|webm|mov|m4v)$/i.test(clean);
}

/** Tag a CDN URL so detail/edit UIs treat it as video even without a file extension. */
export function tagVideoUrl(url: string): string {
  if (!url || isVideoUrl(url)) return url;
  const base = url.split("#")[0] ?? url;
  return `${base}#midora-video`;
}

export function stripMediaTags(url: string): string {
  return url.split("#")[0] ?? url;
}

export type ProductMedia =
  | { kind: "image"; src: string }
  | { kind: "video"; src: string };

export function productMediaItems(p: Product): ProductMedia[] {
  return parseProductImageUrls(p).map<ProductMedia>((src) =>
    isVideoUrl(src) ? { kind: "video", src } : { kind: "image", src }
  );
}

/** Signed-in create with no shop id. The API attaches a personal profile or the only real shop. */
/** Move a listing to one of your shops, or to "Other" (shopId null). */
export function moveProduct(productId: string, shopId: string | null, token?: string | null) {
  return apiFetch<Product>(`/api/v1/products/${encodeURIComponent(productId)}/move`, {
    method: "POST",
    token,
    body: { shop_id: shopId },
  });
}

export function createListing(
  body: CreateProductRequest,
  token?: string | null,
  opts?: { personal?: boolean },
) {
  return apiFetch<Product>(opts?.personal ? "/api/v1/products?personal=true" : "/api/v1/products", {
    method: "POST",
    token,
    body: buildCreatePayload(body),
    timeoutMs: LISTING_SAVE_TIMEOUT_MS,
  });
}

export function createProduct(
  shopId: string,
  body: CreateProductRequest,
  token?: string | null,
) {
  // Publish path can run enqueue + mail/ranking/embed + inline moderation
  // (up to ~MODERATION_INLINE_TIMEOUT). Default apiFetch 20s caused false
  // "timed out" toasts while the product was already saved.
  return apiFetch<Product>(`/api/v1/shops/${encodeURIComponent(shopId)}/products`, {
    method: "POST",
    token,
    body: buildCreatePayload(body),
    timeoutMs: LISTING_SAVE_TIMEOUT_MS,
  });
}

export function listMyProducts(opts?: { page?: number; limit?: number; token?: string }) {
  const params = new URLSearchParams();
  if (opts?.page != null) params.set("page", String(opts.page));
  if (opts?.limit != null) params.set("limit", String(opts.limit));
  const qs = params.toString();
  return apiFetch<Paginated<Product>>(`/api/v1/products/me${qs ? `?${qs}` : ""}`, {
    ...(opts?.token ? { token: opts.token } : {}),
  });
}

export function listShopProducts(
  shopId: string,
  opts?: {
    category?: string;
    search?: string;
    status?: string;
    limit?: number;
    page?: number;
    token?: string;
    includeUnpublished?: boolean;
  },
) {
  const params = new URLSearchParams();
  if (opts?.category) params.set("category", opts.category);
  if (opts?.search) params.set("search", opts.search);
  if (opts?.status) params.set("status", opts.status);
  if (opts?.limit != null) params.set("limit", String(opts.limit));
  if (opts?.page != null) params.set("page", String(opts.page));
  if (opts?.includeUnpublished) params.set("include_unpublished", "true");
  const qs = params.toString();
  return apiFetch<Paginated<Product>>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/products${qs ? `?${qs}` : ""}`,
    opts?.token ? { token: opts.token } : {}
  );
}

export function getProduct(productId: string, opts?: { token?: string }) {
  return apiFetch<Product>(productBase(productId), {
    ...(opts?.token ? { token: opts.token } : {}),
  });
}

export type ProductEngagement = {
  like_count?: number;
  view_count?: number;
  viewer_liked?: boolean;
};

export function getProductEngagement(productId: string, opts?: { token?: string }) {
  return apiFetch<ProductEngagement>(`${productBase(productId)}/engagement`, {
    ...(opts?.token ? { token: opts.token } : {}),
  });
}

export function likeProduct(productId: string, token?: string | null) {
  return apiFetch<unknown>(`${productBase(productId)}/like`, {
    method: "POST",
    token,
    body: "{}",
  });
}

export function unlikeProduct(productId: string, token?: string | null) {
  return apiFetch<unknown>(`${productBase(productId)}/like`, {
    method: "DELETE",
    token,
  });
}

export function updateProduct(
  productId: string,
  body: Partial<CreateProductRequest>,
  token?: string | null,
) {
  return apiFetch<Product>(productBase(productId), {
    method: "PATCH",
    token,
    body: buildPatchPayload(body),
    timeoutMs: LISTING_SAVE_TIMEOUT_MS,
  });
}

export function deleteProduct(productId: string, token?: string | null) {
  return apiFetch<{ deleted?: boolean }>(productBase(productId), {
    method: "DELETE",
    token,
  });
}

export function repostProduct(productId: string, token?: string | null) {
  return apiFetch<Product>(`${productBase(productId)}/repost`, {
    method: "POST",
    token,
  });
}

export function setDiscount(
  productId: string,
  body: { discount_price: number | null; discount_expires_at?: string | null },
  token?: string | null,
) {
  return apiFetch<Product>(`${productBase(productId)}/discount`, {
    method: "POST",
    token,
    body,
  });
}

export function toggleAvailability(productId: string, token?: string | null) {
  return apiFetch<Product>(`${productBase(productId)}/toggle-availability`, {
    method: "POST",
    token,
  });
}

export type HomeFeedProduct = CardIntentFields & {
  id: string;
  shop_id: string;
  title: string;
  price_ugx: number;
  discount_price?: number | null;
  discount_expires_at?: string | null;
  image_urls: string[];
  primary_image?: string;
  stock_quantity: number;
  category?: string | null;
  item_type?: string | null;
  view_count: number;
  like_count: number;
  viewer_liked?: boolean | null;
  listing_score: number;
  average_rating?: number | null;
  review_count?: number | null;
  is_negotiable?: boolean | null;
  location_name?: string | null;
  description?: string | null;
  listing_meta?: Record<string, unknown> | null;
  created_at?: string | null;
  updated_at?: string | null;
  shop: {
    id: string;
    name: string;
    slug: string;
    logo_url?: string | null;
    owner_id?: string | null;
    whatsapp_number?: string | null;
    is_active: boolean;
    category?: string | null;
    trust_score: number;
    trust_badges?: string[];
    available_now: boolean;
    location?: string | null;
    location_lat?: number | null;
    location_lng?: number | null;
    is_personal?: boolean | null;
    seller_name?: string | null;
    joined_at?: string | null;
    last_active_at?: string | null;
  };
  placement?: FeedPlacement;
  placement_reason?: string | null;
  location_reason?: string | null;
  status?: CardStatus | null;
  reposted?: boolean;
  first_posted_at?: string | null;
};

export type FeedPlacement = "organic" | "discovery" | "exploration" | "wildcard" | "boosted" | "sponsored";
/** Public cards get sponsored | closes_today | closing_soon | new; boosted/trending stay tolerated for old payloads. */
export type CardStatus = "sponsored" | "boosted" | "closes_today" | "closing_soon" | "trending" | "new";

/** Server-resolved intent fields on card payloads (Cards & Tags v1.2). Absent on older payloads. */
export type CardIntentFields = {
  intent?: ListingIntent | null;
  opportunity_category?: string | null;
  intent_label?: string | null;
  cta?: CardCta | null;
};

export type HomeFeedResponse = {
  algorithm: HomeFeedProduct[];
  page: number;
  limit: number;
  total: number;
  has_more?: boolean;
  next_cursor?: string | null;
  session?: string | null;
  /** Page 1 of unfiltered Home only: the sponsored row, reordered each session. */
  sponsored?: HomeFeedProduct[];
};

export type SimilarProduct = CardIntentFields & {
  card_status?: CardStatus | null;
  reposted?: boolean;
  id: string;
  shop_id: string;
  title: string;
  description?: string | null;
  price_ugx: number;
  discount_price?: number | null;
  discount_expires_at?: string | null;
  image_urls?: string[] | null;
  category?: string | null;
  item_type?: string | null;
  listing_score: number;
  location_name?: string | null;
  created_at?: string | null;
  view_count: number;
  is_negotiable?: boolean | null;
  stock_quantity?: number | null;
  listing_meta?: Record<string, unknown> | null;
  average_rating?: number | null;
  review_count?: number | null;
  shop_name?: string | null;
  shop_slug?: string | null;
  owner_id?: string | null;
  shop_whatsapp?: string | null;
  shop_is_active?: boolean | null;
  shop_trust_badges?: string[];
  shop_available_now?: boolean | null;
  shop_is_personal?: boolean | null;
  seller_name?: string | null;
  seller_joined_at?: string | null;
  seller_last_active_at?: string | null;
};

export function getSimilarProducts(productId: string, limit = 8) {
  return apiFetch<SimilarProduct[]>(
    `/api/v1/products/${encodeURIComponent(productId)}/similar?limit=${limit}`
  );
}

export const HOME_FEED_PAGE_SIZE = 40;

export function getHomeFeed(opts: {
  limit?: number;
  page?: number;
  cursor?: string | null;
  /** Category label (parent or subcategory). Omit / empty = All. */
  category?: string | null;
  catalog?: CatalogQuery | null;
  token?: string;
  /** Browsing-area preference (not a filter). */
  area?: string | null;
  /** Start a fresh Home session. */
  refresh?: boolean;
  /** Fresh session with no chosen area or history, the order Find in feed reports. */
  neutral?: boolean;
} = {}) {
  const params = new URLSearchParams();
  if (opts.limit) params.set("limit", String(Math.min(200, Math.max(1, opts.limit))));
  if (opts.page && !opts.cursor) params.set("page", String(opts.page));
  if (opts.cursor) params.set("cursor", opts.cursor);
  const area = opts.area !== undefined ? opts.area : typeof window !== "undefined" ? currentBrowseArea() : null;
  if (area) params.set("area", area);
  if (opts.refresh) params.set("refresh", "true");
  if (opts.neutral) params.set("neutral", "true");
  appendCatalogParams(params, {
    ...opts.catalog,
    category: opts.catalog?.category ?? opts.category,
  });
  const bust = feedBustParam();
  if (bust) params.set("fv", bust);
  const qs = params.toString();
  return apiFetch<HomeFeedResponse>(`/api/v1/feed/home${qs ? `?${qs}` : ""}`, {
    ...(opts.token ? { token: opts.token } : {}),
  });
}

export type PopularLocation = { name: string; count: number };

export function getNewListingCount() {
  return apiFetch<{ count: number }>("/api/v1/feed/home/new");
}

export function getPopularLocations(limit = 12) {
  return apiFetch<{ items: PopularLocation[] }>(`/api/v1/feed/locations?limit=${limit}`);
}

export function generateFromImage(
  body: { image_url: string },
  token?: string | null,
) {
  return apiFetch<Record<string, unknown>>("/api/v1/products/generate-from-image", {
    method: "POST",
    token,
    body,
  });
}

export type LikedProduct = CardIntentFields & {
  id: string;
  shop_id: string;
  title: string;
  description?: string | null;
  price_ugx: number;
  discount_price?: number | null;
  discount_expires_at?: string | null;
  image_urls?: string[] | null;
  category?: string | null;
  item_type?: string | null;
  status?: string | null;
  listing_score: number;
  location_name?: string | null;
  is_published: boolean;
  is_negotiable?: boolean | null;
  stock_quantity?: number | null;
  listing_meta?: Record<string, unknown> | null;
  view_count: number;
  created_at?: string | null;
  average_rating?: number | null;
  review_count?: number | null;
  shop_name?: string | null;
  shop_slug?: string | null;
  shop_whatsapp?: string | null;
  owner_id?: string | null;
  shop_is_active?: boolean | null;
  shop_trust_badges?: string[];
  shop_available_now?: boolean | null;
};

export type LikedProductsResponse = {
  items: LikedProduct[];
  total: number;
  page: number;
  limit: number;
};

export function myLikedProducts(opts?: { page?: number; limit?: number }) {
  const params = new URLSearchParams();
  if (opts?.page) params.set("page", String(opts.page));
  if (opts?.limit) params.set("limit", String(opts.limit));
  const qs = params.toString();
  return apiFetch<LikedProductsResponse>(
    `/api/v1/products/me/liked${qs ? `?${qs}` : ""}`,
  );
}
