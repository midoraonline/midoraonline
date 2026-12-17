import { apiFetch } from "./base";
import type { HomeFeedProduct } from "./products";
import type { IntentModeRow } from "./categories";
import type { IntentMode } from "@/lib/listingIntent";
import type { CategoryMetaField } from "@/lib/listingMeta";

export type Paginated<T> = {
  items: T[];
  total?: number;
  page?: number;
  page_size?: number;
  limit?: number;
  total_pages?: number;
};

export type AdminShop = {
  id: string;
  slug: string;
  name: string;
  moderation_status?: "pending" | "approved" | "needs_review" | "rejected" | null;
  moderation_reason?: string | null;
  moderated_at?: string | null;
  /** Set when an admin took the shop down; automatic checks never re-open it. */
  suspended_at?: string | null;
  description?: string | null;
  logo_url?: string | null;
  shop_type?: string | null;
  is_active?: boolean;
  subscription_end_date?: string | null;
  view_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
  owner_id?: string | null;
  owner_email?: string | null;
  owner_full_name?: string | null;
  product_count?: number;
  verification_status?: VerificationStatus;
  verification_requested_at?: string | null;
  verification_reviewed_at?: string | null;
  verification_notes?: string | null;
};

export type AdminSubscription = {
  id: string;
  shop_id?: string | null;
  status?: string | null;
};

export type VerificationStatus =
  | "unverified"
  | "submitted"
  | "pending"
  | "verified"
  | "rejected";

export type AdminVerificationDoc = {
  url: string;
  type?: string;
  label?: string;
};

export type AdminVerification = {
  id: string;
  shop_id: string;
  status: VerificationStatus;
  requested_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  notes?: string | null;
  metadata?: Record<string, unknown> | null;
  submitted_docs?: AdminVerificationDoc[] | null;
  submitted_phone?: string | null;
  submitted_whatsapp?: string | null;
  submitted_location?: string | null;
  shop_duration_days?: number | null;
  current_stage?: number | null;
  badges?: string[] | null;
  stage2_status?: VerificationStatus | null;
  stage3_status?: VerificationStatus | null;
  stage4_status?: VerificationStatus | null;
  shops?: {
    name?: string | null;
    slug?: string | null;
    owner_id?: string | null;
    shop_email?: string | null;
    is_active?: boolean | null;
    created_at?: string | null;
  } | null;
};

export type AdminVerificationStages = {
  shop_id: string;
  badges: string[];
  stage1: { status: string; auto?: boolean };
  stage2: {
    status: string;
    requested_at?: string | null;
    notes?: string | null;
    docs?: AdminVerificationDoc[] | null;
    phone?: string | null;
    whatsapp?: string | null;
    location?: string | null;
  };
  stage3: {
    status: string;
    requested_at?: string | null;
    notes?: string | null;
    docs?: AdminVerificationDoc[] | null;
  };
  stage4?: {
    status: string;
    requested_at?: string | null;
    notes?: string | null;
    docs?: AdminVerificationDoc[] | null;
  };
};

export type AdminStatsSummary = {
  total_shops: number;
  active_shops: number;
  inactive_shops: number;
  total_products: number;
  total_users: number;
  total_subscription_revenue_ugx: number;
  total_shop_views: number;
  total_product_views: number;
  pending_verifications: number;
  verified_shops: number;
  rejected_shops: number;
  total_reports: number;
  total_flagged_comments: number;
  total_conversations: number;
  total_messages: number;
  total_impressions?: number;
  impressions_last_24h?: number;
  total_reach?: number;
  whatsapp_clicks_window?: number;
  messages_window?: number;
  whatsapp_clicks_today?: number;
  active_boosts?: number;
  fraud_alerts?: number;
  boost_revenue_today_ugx?: number;
  boost_purchases_today?: number;
};

export type TrendPoint = { day: string; count: number };

export type DistributionSlice = { label: string; value: number };

export type TopShop = {
  id: string;
  name: string;
  slug: string;
  shop_type?: string | null;
  is_active?: boolean;
  created_at?: string | null;
  view_count: number;
  impressions?: number;
  product_count: number;
  published_product_count: number;
  like_count: number;
  follower_count: number;
  verification_status: VerificationStatus;
};

export type TopProduct = {
  id: string;
  title: string;
  category?: string | null;
  item_type?: string | null;
  shop_id: string;
  shop_name?: string | null;
  view_count: number;
  like_count: number;
  price_ugx: number;
  is_published?: boolean;
};

export type AdminStatsOverview = {
  generated_at: string;
  window_days: number;
  summary: AdminStatsSummary;
  role_breakdown: Array<{ role: string; count: number }>;
  trends: {
    shops: TrendPoint[];
    products: TrendPoint[];
    users: TrendPoint[];
    impressions?: TrendPoint[];
    whatsapp?: TrendPoint[];
    messages?: TrendPoint[];
  };
  top_shops: TopShop[];
  top_products: TopProduct[];
  most_seen?: Array<{ id: string; title: string | null; shop_name?: string | null; impressions: number; reach: number }>;
  distributions: {
    shop_types: DistributionSlice[];
    product_categories: DistributionSlice[];
    product_item_types: DistributionSlice[];
    verification_status: DistributionSlice[];
    impression_pools?: DistributionSlice[];
  };
};

export function listShops(adminKey?: string) {
  return apiFetch<Paginated<AdminShop>>("/api/v1/admin/shops/", { adminKey });
}

export type WhatsAppCheck = { key: "config" | "phone" | "template"; label: string; ok: boolean; detail: string };

export type WhatsAppStatus = {
  ready: boolean;
  checks: WhatsAppCheck[];
  phone: { display_phone_number?: string; verified_name?: string; quality_rating?: string } | null;
  template: { name?: string; status?: string; category?: string; language?: string } | null;
};

export function getWhatsAppStatus() {
  return apiFetch<WhatsAppStatus>("/api/v1/admin/whatsapp/status", { timeoutMs: 30_000 });
}

export function setShopActive(shopId: string, is_active = true, adminKey?: string) {
  const params = new URLSearchParams({ is_active: String(is_active) });
  return apiFetch<AdminShop>(
    `/api/v1/admin/shops/${encodeURIComponent(shopId)}/active?${params.toString()}`,
    { method: "PATCH", adminKey }
  );
}

export function listSubscriptions(adminKey?: string) {
  return apiFetch<Paginated<AdminSubscription>>("/api/v1/admin/subscriptions/", {
    adminKey,
  });
}

export function listVerifications(
  params: {
    status?: VerificationStatus | "all";
    limit?: number;
    includeUnverified?: boolean;
  } = {},
  adminKey?: string
) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.includeUnverified) qs.set("include_unverified", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: AdminVerification[] }>(
    `/api/v1/admin/shops/verifications${suffix}`,
    { adminKey }
  );
}

export function approveVerification(
  shopId: string,
  notes?: string,
  opts?: { stage?: 2 | 3 | 4; adminKey?: string },
) {
  const stage = opts?.stage ?? 2;
  const params = new URLSearchParams({ stage: String(stage) });
  return apiFetch<AdminVerification>(
    `/api/v1/admin/shops/verifications/${encodeURIComponent(shopId)}/approve?${params}`,
    { method: "POST", body: { notes: notes ?? null }, adminKey: opts?.adminKey },
  );
}

export function rejectVerification(
  shopId: string,
  notes?: string,
  opts?: { stage?: 2 | 3 | 4; adminKey?: string },
) {
  const stage = opts?.stage ?? 2;
  const params = new URLSearchParams({ stage: String(stage) });
  return apiFetch<AdminVerification>(
    `/api/v1/admin/shops/verifications/${encodeURIComponent(shopId)}/reject?${params}`,
    { method: "POST", body: { notes: notes ?? null }, adminKey: opts?.adminKey },
  );
}

export function queueVerification(
  shopId: string,
  notes?: string,
  adminKey?: string
) {
  return apiFetch<AdminVerification>(
    `/api/v1/admin/shops/verifications/${encodeURIComponent(shopId)}/queue`,
    { method: "POST", body: { notes: notes ?? null }, adminKey }
  );
}

export function getVerificationStages(shopId: string, adminKey?: string) {
  return apiFetch<AdminVerificationStages>(
    `/api/v1/admin/shops/verifications/${encodeURIComponent(shopId)}/stages`,
    { adminKey },
  );
}

export function statsOverview(adminKey?: string) {
  return apiFetch<AdminStatsOverview>("/api/v1/admin/stats/overview", { adminKey });
}

export type AdminReport = {
  id: string;
  product_id: string;
  reporter_id: string;
  reason: string;
  description?: string | null;
  resolved: boolean;
  created_at: string;
  product?: { title?: string; shop_id?: string } | null;
  reporter?: AdminReporter | null;
  listing?: {
    id: string;
    title?: string | null;
    price_ugx?: number | null;
    discount_price?: number | null;
    item_type?: string | null;
    status?: string | null;
    thumbnail_url?: string | null;
    shop_name?: string | null;
    shop_slug?: string | null;
    seller_name?: string | null;
  } | null;
};

export type AdminReporter = { id: string; full_name?: string | null; email?: string | null };

export function listReports(params: { resolved?: boolean; limit?: number; page?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.resolved !== undefined) qs.set("resolved", String(params.resolved));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.page) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: AdminReport[]; total: number }>(`/api/v1/admin/reports${suffix}`);
}

export function resolveReport(reportId: string) {
  return apiFetch<{ status: string }>(
    `/api/v1/admin/reports/${encodeURIComponent(reportId)}/resolve`,
    { method: "PATCH" }
  );
}

export type AdminComment = {
  id: string;
  comment: string;
  is_flagged: boolean;
  created_at: string;
  user?: { full_name?: string } | null;
  product?: { title?: string } | null;
  shop?: { name?: string } | null;
};

export function listComments(params: { flagged?: boolean; limit?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.flagged !== undefined) qs.set("flagged", String(params.flagged));
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ product_comments: AdminComment[]; shop_comments: AdminComment[] }>(
    `/api/v1/admin/comments${suffix}`
  );
}

export function toggleCommentFlag(commentId: string, table: "product_comments" | "shop_comments") {
  return apiFetch<{ status: string; is_flagged: boolean }>(
    `/api/v1/admin/comments/${encodeURIComponent(commentId)}/flag?table=${table}`,
    { method: "PATCH" }
  );
}

export type AdminConversation = {
  id: string;
  buyer_id: string;
  seller_id: string;
  last_message?: string | null;
  last_message_at?: string | null;
  created_at: string;
  buyer?: { full_name?: string; email?: string } | null;
  seller?: { full_name?: string; email?: string } | null;
  shop_name?: string | null;
  message_count?: number;
};

export type AdminChatMessage = { id: string; sender_id: string; content: string; read_at?: string | null; created_at: string };

type ChatPerson = { id: string; full_name?: string | null; email?: string | null } | null;

export type AdminConversationDetail = {
  conversation: AdminConversation & {
    buyer?: ChatPerson;
    seller?: ChatPerson;
    shop?: { id: string; name: string; slug: string | null } | null;
    product?: { id: string; title: string } | null;
  };
  messages: AdminChatMessage[];
};

/** Opens one chat read-only. The API records every view in the admin audit log. */
export function adminGetConversation(id: string) {
  return apiFetch<AdminConversationDetail>(`/api/v1/admin/chat/conversations/${encodeURIComponent(id)}`);
}

export function adminListConversations(params: { limit?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: AdminConversation[]; total: number }>(
    `/api/v1/admin/chat/conversations${suffix}`
  );
}

export function adminMessageCount() {
  return apiFetch<{ count: number }>("/api/v1/admin/chat/messages/count");
}

export type AdminListingProduct = {
  id: string;
  shop_id: string;
  title: string;
  description?: string | null;
  price_ugx: number;
  image_urls?: string[] | null;
  category?: string | null;
  item_type: string;
  status: string;
  listing_score?: number | null;
  location_name?: string | null;
  is_published: boolean;
  view_count: number;
  created_at: string;
  shop_name?: string | null;
  shop_slug?: string | null;
  owner_id?: string | null;
  reports_count: number;
  /** Newest automatic or admin check of this listing. */
  moderation?: { status: string; reason: string | null; stage: string | null; decided_at: string | null } | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_notes?: string | null;
};

export function listAdminListings(params: { status?: string; limit?: number; page?: number; search?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.search) qs.set("search", params.search);
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.page) qs.set("page", String(params.page));
  return apiFetch<{
    items: AdminListingProduct[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  }>(`/api/v1/admin/listings?${qs.toString()}`);
}

export function reviewListing(listingId: string, action: "approve" | "reject", notes?: string) {
  const qs = new URLSearchParams({ action, notes: notes ?? "" });
  if (!notes) qs.delete("notes");
  return apiFetch<AdminListingProduct>(
    `/api/v1/admin/listings/${encodeURIComponent(listingId)}/review?${qs.toString()}`,
    { method: "POST" }
  );
}

export type AdminFeedback = {
  id: string;
  feedback_text: string;
  created_at: string;
  user_id?: string | null;
  users?: { full_name?: string | null; email?: string | null } | null;
};

export function listFeedback(limit: number = 100) {
  return apiFetch<{ items: AdminFeedback[] }>(`/api/v1/admin/feedback?limit=${limit}`);
}

// ---------------------------------------------------------------------------
// Feed scoring config
// ---------------------------------------------------------------------------

export type FeedConfigResponse = {
  defaults: Record<string, number>;
  overrides: Record<string, number>;
  applied: Record<string, number>;
  updated_at?: string | null;
  overridable_keys: string[];
  /** Allowed [min, max] per setting; the API pulls saved values into this range. */
  bounds?: Record<string, [number, number]>;
};

export type FeedConfigTestRow = {
  id: string;
  title: string;
  shop_id: string;
  components: Record<string, number>;
  total: number;
  baseline_total: number;
  delta: number;
};

export type FeedConfigTestResponse = {
  sample_size: number;
  results: FeedConfigTestRow[];
  summary: {
    sample_size: number;
    avg_score: number;
    avg_baseline: number;
    max_delta: number;
    min_delta: number;
  };
};

export function getFeedConfig() {
  return apiFetch<FeedConfigResponse>("/api/v1/admin/feed/config");
}

export function putFeedConfig(overrides: Record<string, number>) {
  return apiFetch<{ ok: boolean; overrides: Record<string, number>; applied: Record<string, number> }>(
    "/api/v1/admin/feed/config",
    { method: "PUT", body: { overrides } },
  );
}

export function resetFeedConfig() {
  return apiFetch<{ ok: boolean; applied: Record<string, number> }>(
    "/api/v1/admin/feed/config/reset",
    { method: "POST" },
  );
}

export function testFeedConfig(overrides: Record<string, number>, sample_size = 25) {
  return apiFetch<FeedConfigTestResponse>(
    "/api/v1/admin/feed/config/test",
    { method: "POST", body: { overrides, sample_size } },
  );
}

export type FeedPreviewLane = "product" | "service" | "opportunity";

export type FeedPreviewSide = {
  stage: number;
  eligible: number;
  type_mix: boolean;
  paid: boolean;
  has_more: boolean;
  lanes_on_page: Record<FeedPreviewLane, number>;
  available: Partial<Record<FeedPreviewLane, number>>;
  /** `score` is what Home ordered by (area blended in); `base` is the listing score, the sum of `parts` (penalty is negative). */
  scores: Record<
    string,
    {
      score: number | null;
      base: number | null;
      parts: Record<string, number>;
      mode: string | null;
      reason: string | null;
      area: { weight: number; fit: number; ring: string | null } | null;
    }
  >;
  cards: HomeFeedProduct[];
};

export type FeedPreviewResponse = {
  page: number;
  limit: number;
  area: string;
  unchanged: boolean;
  draft_version: string;
  current: FeedPreviewSide;
  draft: FeedPreviewSide;
  /** Organic Home position under the live (`before`) and draft (`after`) settings. */
  changes: Record<string, { before: number | null; after: number }>;
  summary: { moved_up: number; moved_down: number; new_on_page: number; left_page: number };
};

/** Home as a first-time visitor would see it with the draft settings, next to the live Home. Saves nothing. */
export function previewFeedConfig(body: { overrides: Record<string, number>; page: number; limit: number; area?: string | null }, signal?: AbortSignal) {
  return apiFetch<FeedPreviewResponse>("/api/v1/admin/feed/config/preview", {
    method: "POST",
    body: { ...body, area: body.area || undefined },
    signal,
  });
}

export type AdminCategory = {
  slug: string;
  label: string;
  sort_order: number;
  parent_slug?: string | null;
  metadata?: CategoryMetaField[];
  fields?: CategoryMetaField[];
  effective_fields?: CategoryMetaField[];
};

export function adminListCategories() {
  return apiFetch<AdminCategory[] | { items: AdminCategory[] }>(
    "/api/v1/admin/settings/categories",
  ).then((raw) => (Array.isArray(raw) ? raw : raw.items ?? []));
}

export function adminCreateCategory(body: {
  slug: string;
  label: string;
  parent_slug?: string | null;
  sort_order?: number;
  metadata?: CategoryMetaField[];
}) {
  return apiFetch<AdminCategory>("/api/v1/admin/settings/categories", {
    method: "POST",
    body,
  });
}

export function adminUpdateCategory(
  slug: string,
  body: Partial<Pick<AdminCategory, "label" | "parent_slug" | "sort_order" | "metadata" | "fields">>,
) {
  return apiFetch<AdminCategory>(
    `/api/v1/admin/settings/categories/${encodeURIComponent(slug)}`,
    { method: "PATCH", body },
  );
}

export function adminDeleteCategory(slug: string) {
  return apiFetch<{ status: string; slug: string }>(
    `/api/v1/admin/settings/categories/${encodeURIComponent(slug)}`,
    { method: "DELETE" },
  );
}

export type AdminIntentModeChange = IntentModeRow & {
  previous_mode: IntentMode;
  /** Seeking listings in this category; they keep their stored intent. */
  affected_seeking_listings: number;
};

export function adminListIntentModes() {
  return apiFetch<{ items: IntentModeRow[] }>("/api/v1/admin/settings/categories/intent-modes").then(
    (raw) => raw.items ?? [],
  );
}

/** 422 `unsupported_intent_mode` for categories without seeking wording. */
export function adminSetCategoryIntentMode(slug: string, intent_mode: IntentMode) {
  return apiFetch<AdminIntentModeChange>(
    `/api/v1/admin/settings/categories/${encodeURIComponent(slug)}/intent-mode`,
    { method: "PATCH", body: { intent_mode } },
  );
}


export type AdminSellerReport = {
  id: string;
  seller_id: string;
  reporter_id?: string;
  reason: string;
  description?: string | null;
  resolved: boolean;
  created_at: string;
  reporter?: AdminReporter | null;
  seller?: {
    id: string;
    name: string;
    owner_name?: string | null;
    logo_url?: string | null;
    slug?: string | null;
    verified: boolean;
    listing_count: number;
    business_count: number;
    owner?: AdminSellerOwner | null;
    businesses?: AdminSellerBusiness[];
  } | null;
};

export type AdminSellerOwner = {
  email?: string | null;
  phone_number?: string | null;
  phone_verified?: boolean | null;
  email_verified?: boolean | null;
  status?: string | null;
  role?: string | null;
  joined_at?: string | null;
};

export type AdminSellerBusiness = {
  id: string;
  name?: string | null;
  slug?: string | null;
  logo_url?: string | null;
  location?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  description?: string | null;
  is_active?: boolean | null;
  trust_badges?: string[];
  listing_count?: number;
  created_at?: string | null;
};

export type AdminListingDetail = {
  listing: Record<string, unknown> & { id: string; title?: string; status?: string };
  shop: (Record<string, unknown> & { id: string; name?: string; slug?: string }) | null;
  owner: (Record<string, unknown> & { id: string }) | null;
  reports: { id: string; reason: string; description?: string | null; resolved: boolean; created_at: string }[];
  stats?: {
    window_days: number;
    impressions: number;
    reach: number;
    boosted_impressions: number;
    views: number;
    unique_viewers: number;
    contacts: number;
    likes: number;
    view_rate: number;
  } | null;
};

export type AdminNearDupe = {
  id: string;
  product_id?: string | null;
  seller_id?: string | null;
  title: string;
  reason?: string | null;
  status: string;
  created_at: string;
  scores?: Record<string, unknown>;
};

export function listSellerReports(params: { resolved?: boolean; limit?: number; page?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.resolved !== undefined) qs.set("resolved", String(params.resolved));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.page) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: AdminSellerReport[]; total: number }>(
    `/api/v1/admin/seller-reports${suffix}`,
  );
}

export function resolveSellerReport(reportId: string) {
  return apiFetch<{ status: string }>(
    `/api/v1/admin/seller-reports/${encodeURIComponent(reportId)}/resolve`,
    { method: "PATCH" },
  );
}

export function listTrustQueue(params: { limit?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{
    product_reports: AdminReport[];
    seller_reports: AdminSellerReport[];
    near_dupes: AdminNearDupe[];
    manual_review?: AdminNearDupe[];
    counts: {
      product_reports: number;
      seller_reports: number;
      near_dupes: number;
      manual_review?: number;
    };
  }>(`/api/v1/admin/trust-queue${suffix}`);
}

export function listNearDuplicates(params: { limit?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ items: AdminNearDupe[]; total: number }>(
    `/api/v1/admin/near-duplicates${suffix}`,
  );
}

// ---- Users -----------------------------------------------------------------

export type AdminUserRole = "customer" | "merchant" | "admin" | "staff";
export type AdminUserStatus = "active" | "suspended" | "blocked" | "deleted";

export type AdminUser = {
  id: string;
  email: string;
  full_name?: string | null;
  phone_number?: string | null;
  phone_verified?: boolean | null;
  email_verified?: boolean | null;
  user_role: AdminUserRole;
  status: AdminUserStatus;
  created_at?: string | null;
  last_seen_at?: string | null;
  avatar_url?: string | null;
};

export type AdminUserDetail = {
  user: AdminUser;
  shops: { id: string; name: string; slug: string; is_active?: boolean; logo_url?: string | null }[];
  listings_count: number;
  verification: { email: boolean; phone: boolean; identity: boolean; business: boolean };
};

export type AdminUserFilters = {
  q?: string;
  role?: AdminUserRole | "";
  verified?: "email" | "phone" | "unverified" | "";
  status?: AdminUserStatus | "";
  page?: number;
  limit?: number;
};

export function listUsers(filters: AdminUserFilters = {}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const qs = params.toString();
  return apiFetch<Paginated<AdminUser> & { total: number; total_pages: number }>(
    `/api/v1/admin/users${qs ? `?${qs}` : ""}`,
  );
}

export function getUser(userId: string) {
  return apiFetch<AdminUserDetail>(`/api/v1/admin/users/${encodeURIComponent(userId)}`);
}

export function setUserRole(userId: string, role: AdminUserRole) {
  return apiFetch<AdminUser>(`/api/v1/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: { role },
  });
}

export function setUserStatus(userId: string, status: "active" | "suspended") {
  return apiFetch<AdminUser>(`/api/v1/admin/users/${encodeURIComponent(userId)}/status`, {
    method: "POST",
    body: { status },
  });
}

export function deleteUser(userId: string) {
  return apiFetch<{ message: string }>(`/api/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}
