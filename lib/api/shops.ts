import { apiFetch } from "./base";
import type { Product } from "./products";
import type { ShopAvailability } from "@/lib/shopHours";
import { realShops } from "@/lib/shop/realShops";

export type ShopLiveState = "live" | "checking" | "needs_changes" | "taken_down";

export type ShopType = "product" | "service" | "both";

export type Contact = {
  label?: string | null;
  value: string;
  type?: string | null;
};

export type SocialLink = {
  platform?: string | null;
  url: string;
};

/** New object, or the previous free-text / `{ days, hours }` value. */
export type Availability = ShopAvailability | string | {
  days?: string | null;
  hours?: string | null;
  legacy_text?: string | null;
  note?: string | null;
};

export type ShopLocation = {
  display?: string;
  city?: string;
  country?: string;
  /** WGS84 — set when place is chosen via Nominatim / Near me flows */
  lat?: number;
  lng?: number;
};

export type ThemeConfig = Record<string, unknown>;

export type Shop = {
  id: string;
  owner_id?: string | null;
  slug: string;
  name: string;
  shop_type?: ShopType | null;
  is_active?: boolean;
  category?: string | null;
  location?: string | ShopLocation | null;
  description?: string | null;
  about?: string | null;
  shop_email?: string | null;
  whatsapp_number?: string | null;
  whatsapp_verified?: boolean | null;
  /** true = number confirmed (older shops were confirmed by a lookup, new ones by a WhatsApp code). */
  whatsapp_registered?: boolean | null;
  contacts?: Contact[] | null;
  social_links?: SocialLink[] | null;
  availability?: Availability | null;
  availability_text?: string | null;
  is_open_now?: boolean | null;
  next_change?: string | null;
  theme_config?: ThemeConfig | null;
  logo_url?: string | null;
  subscription_end_date?: string | null;
  view_count?: number | null;
  trust_score?: number | null;
  available_now?: boolean | null;
  last_seen_at?: string | null;
  owner_phone_verified?: boolean | null;
  follower_count?: number | null;
  like_count?: number | null;
  viewer_following?: boolean | null;
  viewer_liked_shop?: boolean | null;
  trust_badges?: string[];
  /** Owner list only (`/shops/me`). */
  live_state?: ShopLiveState;
  /** Owner list only: the ID step (stage 2) of verification. */
  identity_status?: VerificationStatus;
  created_at?: string | null;
  /** Hidden seller profile. Not a public storefront. */
  is_personal?: boolean | null;
  seller_name?: string | null;
  joined_at?: string | null;
  last_active_at?: string | null;
};

export type Paginated<T> = {
  items: T[];
  total?: number | null;
  page?: number | null;
  page_size?: number;
  limit?: number;
  total_pages?: number | null;
  has_more?: boolean;
  next_cursor?: string | null;
};

export const SHOPS_PAGE_SIZE = 48;

export function listPublic(opts?: {
  search?: string;
  shop_type?: string;
  page?: number;
  limit?: number;
  exclude_ids?: string[];
}) {
  const params = new URLSearchParams();
  if (opts?.search) params.set("search", opts.search);
  if (opts?.shop_type) params.set("shop_type", opts.shop_type);
  if (opts?.page != null) params.set("page", String(opts.page));
  if (opts?.limit != null) params.set("limit", String(opts.limit));
  if (opts?.exclude_ids?.length) {
    params.set("exclude_ids", opts.exclude_ids.slice(-500).join(","));
  }
  const qs = params.toString();
  return apiFetch<Paginated<Shop>>(`/api/v1/shops${qs ? `?${qs}` : ""}`).then((res) => ({
    ...res,
    items: realShops(res.items ?? []),
  }));
}

export async function productCategoriesForShops(
  shopIds: string[],
): Promise<Record<string, string[]>> {
  const ids = [...new Set(shopIds.filter(Boolean))].slice(0, 200);
  if (ids.length === 0) return {};
  const params = new URLSearchParams({ shop_ids: ids.join(",") });
  const res = await apiFetch<{ categories?: Record<string, string[]> }>(
    `/api/v1/shops/product-categories?${params.toString()}`,
  );
  return res.categories ?? {};
}

/** Paginate through all public shops (API max 100 per page). Prefer listPublic + load-more. */
export async function listAllPublic(opts?: {
  search?: string;
  shop_type?: string;
}): Promise<Shop[]> {
  const pageSize = 100;
  let page = 1;
  const all: Shop[] = [];
  let total = 0;

  while (page <= 50) {
    const res = await listPublic({ ...opts, page, limit: pageSize });
    const items = res.items ?? [];
    total = res.total ?? items.length;
    all.push(...items);
    if (all.length >= total || items.length < pageSize) break;
    page += 1;
  }

  return all;
}

export function bySlug(slug: string, opts?: { token?: string }) {
  return apiFetch<Shop>(`/api/v1/shops/by-slug/${encodeURIComponent(slug)}`, {
    ...(opts?.token ? { token: opts.token } : {}),
  });
}

export type ShopEngagement = {
  follower_count?: number;
  like_count?: number;
  view_count?: number;
  viewer_following?: boolean;
  viewer_liked_shop?: boolean;
  whatsapp_clicks?: number;
  messages?: number;
};

export function getShopEngagement(shopId: string, opts?: { token?: string }) {
  return apiFetch<ShopEngagement>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/engagement`,
    opts?.token ? { token: opts.token } : {}
  );
}

export function followShop(shopId: string, token?: string | null) {
  return apiFetch<unknown>(`/api/v1/shops/${encodeURIComponent(shopId)}/follow`, {
    method: "POST",
    token,
    body: "{}",
  });
}

export function unfollowShop(shopId: string, token?: string | null) {
  return apiFetch<unknown>(`/api/v1/shops/${encodeURIComponent(shopId)}/follow`, {
    method: "DELETE",
    token,
  });
}

export function likeShop(shopId: string, token?: string | null) {
  return apiFetch<unknown>(`/api/v1/shops/${encodeURIComponent(shopId)}/like`, {
    method: "POST",
    token,
    body: "{}",
  });
}

export function unlikeShop(shopId: string, token?: string | null) {
  return apiFetch<unknown>(`/api/v1/shops/${encodeURIComponent(shopId)}/like`, {
    method: "DELETE",
    token,
  });
}

export function myShops(token?: string | null) {
  return apiFetch<Paginated<Shop>>("/api/v1/shops/me", { token }).then((res) => ({
    ...res,
    items: realShops(res.items ?? []),
  }));
}

export type EngagementShop = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  shop_type?: string | null;
  is_active?: boolean;
  is_personal?: boolean | null;
  view_count?: number;
  follower_count?: number;
  like_count?: number;
};

export type MerchantStats = {
  total_shops: number;
  active_shops: number;
  total_shop_views: number;
  total_followers: number;
  total_shop_likes: number;
  total_products: number;
  total_product_views: number;
  total_product_likes: number;
  total_whatsapp_clicks: number;
  total_messages: number;
};

export function myFollowedShops() {
  return apiFetch<{ items: EngagementShop[]; total: number }>("/api/v1/shops/me/followed").then(
    (res) => {
      const items = realShops(res.items ?? []);
      return { ...res, items, total: items.length };
    },
  );
}

export function myLikedShops() {
  return apiFetch<{ items: EngagementShop[]; total: number }>("/api/v1/shops/me/liked").then(
    (res) => {
      const items = realShops(res.items ?? []);
      return { ...res, items, total: items.length };
    },
  );
}

export function myStats() {
  return apiFetch<MerchantStats>("/api/v1/shops/me/stats");
}

export type ListingActivity = {
  impressions: number;
  reach: number;
  boosted_impressions: number;
  views: number;
  unique_viewers: number;
  whatsapp_clicks: number;
  call_clicks: number;
  messages: number;
  shares: number;
  likes: number;
  comments: number;
  reviews: number;
  reports: number;
  contacts: number;
  view_rate: number;
  contact_rate: number;
};

export type ActivityDay = { day: string; impressions: number; views: number; contacts: number };

export type MerchantAnalyticsListing = ListingActivity & {
  id: string;
  title: string;
  category?: string | null;
  shop_id: string;
  price_ugx: number;
  image_url?: string | null;
  live: boolean;
};

export type MerchantAnalytics = {
  generated_at: string;
  window_days: number;
  summary: ListingActivity & {
    total_shops: number;
    active_shops: number;
    total_products: number;
    live_products: number;
  };
  listings: MerchantAnalyticsListing[];
  daily: ActivityDay[];
};

export type ListingStats = {
  generated_at: string;
  window_days: number;
  listing: { id: string; title: string; category?: string | null; live: boolean; posted_at?: string | null };
  stats: ListingActivity;
  daily: ActivityDay[];
};

export function isAnalyticsDisabledBody(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const row = data as { enabled?: unknown; code?: unknown };
  return row.enabled === false && row.code === "analytics_disabled";
}

export function myAnalytics(days = 30) {
  return apiFetch<MerchantAnalytics>(
    `/api/v1/shops/me/analytics?days=${encodeURIComponent(days)}`,
    { timeoutMs: 45_000 },
  );
}

export function listingStats(listingId: string, days = 30) {
  return apiFetch<ListingStats>(
    `/api/v1/shops/me/listings/${encodeURIComponent(listingId)}/stats?days=${encodeURIComponent(days)}`,
  );
}


export type CreateShopRequest = {
  name: string;
  slug: string;
  description?: string;
  about?: string;
  logo_url?: string;
  shop_email?: string;
  whatsapp_number?: string;
  contacts?: Contact[];
  social_links?: SocialLink[];
  location?: ShopLocation;
  availability?: Availability | null;
  theme_config?: ThemeConfig;
  shop_type?: ShopType;
  category?: string;
};

export function createShop(body: CreateShopRequest, token?: string | null) {
  // No trailing slash — Next.js / proxies often strip it, which caused
  // POST /shops/ → POST /shops and a FastAPI 405 Method Not Allowed.
  return apiFetch<Shop>("/api/v1/shops", {
    method: "POST",
    token,
    body,
  });
}

export function getShop(shopId: string, opts?: { token?: string }) {
  return apiFetch<Shop>(`/api/v1/shops/${encodeURIComponent(shopId)}`, {
    ...(opts?.token ? { token: opts.token } : {}),
  });
}

export type UpdateShopRequest = Partial<
  Omit<CreateShopRequest, "description" | "about" | "logo_url" | "shop_email" | "whatsapp_number" | "location" | "availability">
> & {
  description?: string | null;
  about?: string | null;
  logo_url?: string | null;
  shop_email?: string | null;
  whatsapp_number?: string | null;
  location?: ShopLocation | null;
  availability?: Availability | null;
  is_active?: boolean;
};

export function updateShop(
  shopId: string,
  body: UpdateShopRequest,
  token?: string | null,
) {
  return apiFetch<Shop>(`/api/v1/shops/${encodeURIComponent(shopId)}`, {
    method: "PATCH",
    token,
    body,
  });
}

export function generateLogo(shopId: string, token?: string | null) {
  return apiFetch<{ logo_url?: string | null }>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/logo/generate`,
    { method: "POST", token }
  );
}

export function sendShopWhatsAppCode(shopId: string, whatsappNumber?: string) {
  return apiFetch<{ message: string; verified: boolean; whatsapp_number: string }>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/whatsapp/send-code`,
    { method: "POST", body: whatsappNumber ? { whatsapp_number: whatsappNumber } : undefined },
  );
}

export function verifyShopWhatsAppCode(shopId: string, code: string) {
  return apiFetch<Shop>(`/api/v1/shops/${encodeURIComponent(shopId)}/whatsapp/verify`, {
    method: "POST",
    body: { code },
  });
}

export type VerificationStatus =
  | "unverified"
  | "submitted"
  | "pending"
  | "verified"
  | "rejected";

export type DocumentUpload = {
  url: string;
  type: string;
  label: string;
};

export type Verification = {
  id: string;
  shop_id: string;
  status: VerificationStatus;
  requested_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  notes?: string | null;
  metadata?: Record<string, unknown> | null;
  submitted_docs?: DocumentUpload[] | null;
  submitted_phone?: string | null;
  submitted_whatsapp?: string | null;
  submitted_location?: string | null;
  shop_duration_days?: number;
  current_stage?: number;
  badges?: string[];
  stage2_status?: VerificationStatus;
  stage3_status?: VerificationStatus;
  stage4_status?: VerificationStatus;
};

export function getVerification(shopId: string, token?: string | null) {
  return apiFetch<Verification>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/verification`,
    { token }
  );
}

export function submitForVerificationStage(
  shopId: string,
  stage: 2 | 3 | 4,
  body: {
    notes?: string;
    documents?: DocumentUpload[];
    submitted_phone?: string;
    submitted_whatsapp?: string;
    submitted_location?: string;
    request_review?: boolean;
    /** Typed details for the stage (registration number, TIN, licence...). */
    metadata?: Record<string, string>;
  } = {},
  token?: string | null
) {
  return apiFetch<Verification>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/verification/submit`,
    { method: "POST", token, body: { ...body, stage } }
  );
}

export function requestVerificationReview(
  shopId: string,
  body: { stage?: 2 | 3 | 4; notes?: string } = {},
  token?: string | null
) {
  return apiFetch<Verification>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/verification/request-review`,
    { method: "POST", token, body }
  );
}

export function submitForVerification(
  shopId: string,
  body: {
    notes?: string;
    metadata?: Record<string, unknown>;
    documents?: DocumentUpload[];
    submitted_phone?: string;
    submitted_whatsapp?: string;
    submitted_location?: string;
  } = {},
  token?: string | null
) {
  return apiFetch<Verification>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/verification/submit`,
    { method: "POST", token, body }
  );
}

export type ShopDashboardResponse = {
  shop: Shop;
  engagement: ShopEngagement;
  products: Product[];
  lead_stats: Record<string, unknown>;
};

export function getShopDashboard(shopId: string) {
  return apiFetch<ShopDashboardResponse>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/dashboard`
  );
}

/** Refresh shop available_now from the owner's online presence (not a manual on/off). */
export function toggleShopAvailability(shopId: string, token?: string | null) {
  return apiFetch<Shop>(
    `/api/v1/shops/${encodeURIComponent(shopId)}/toggle-availability`,
    { method: "POST", token }
  );
}
