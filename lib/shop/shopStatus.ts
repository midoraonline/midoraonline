import type { Shop, ShopLiveState, VerificationStatus } from "@/lib/api/shops";
import type { StatusTone } from "@/components/dashboard/ui";

type LiveStatus = { state: ShopLiveState; label: string; tone: StatusTone; hint: string | null };

/** Owner-facing live state. Older API responses without `live_state` fall back to is_active. */
export function shopLiveStatus(shop: Pick<Shop, "is_active" | "live_state">): LiveStatus {
  const state: ShopLiveState = shop.live_state ?? (shop.is_active ? "live" : "checking");
  const view = (label: string, tone: StatusTone, hint: string | null = null): LiveStatus => ({ state, label, tone, hint });
  switch (state) {
    case "live":
      return view("Live", "ok");
    case "needs_changes":
      return view("Needs changes", "bad", "Edit your shop details and we'll check them again.");
    case "taken_down":
      return view("Taken down", "bad", "Our team took this shop down. Contact support to find out why.");
    default:
      return view("Being checked", "warn", "We're checking your shop. It goes live when the check passes.");
  }
}

export type IdentityStep = { label: string; href: string; status: VerificationStatus };

// What the seller should do next for each ID status. "pending" and "verified" need nothing.
const NEXT: Partial<Record<VerificationStatus, string>> = {
  unverified: "Verify your ID",
  submitted: "Send your ID for review",
  rejected: "Fix your ID details",
};
const PROGRESS: VerificationStatus[] = ["verified", "pending", "submitted", "rejected", "unverified"];

/**
 * The ID step for the reminder banner, matching the shop verification page.
 * The ID badge counts for the whole account, so one verified (or in-review) shop is enough.
 */
export function identityStep(shops: Pick<Shop, "id" | "trust_badges" | "identity_status">[]): IdentityStep | null {
  // ID checks hang off a shop, so a seller without one opens a shop first.
  if (shops.length === 0) return { label: "Open a shop", href: "/open-shop", status: "unverified" };
  const statusOf = (s: (typeof shops)[number]): VerificationStatus =>
    s.trust_badges?.includes("identity_verified") ? "verified" : (s.identity_status ?? "unverified");
  const best = [...shops].sort((a, b) => PROGRESS.indexOf(statusOf(a)) - PROGRESS.indexOf(statusOf(b)))[0];
  const status = statusOf(best);
  const label = NEXT[status];
  return label ? { label, href: `/merchant/shops/${best.id}/verification`, status } : null;
}
