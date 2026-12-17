"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiShops } from "@/lib/api";
import { ApiError } from "@/lib/api/base";
import { platformActionMessage } from "@/lib/platformMessages";
import { usePlatformAnalytics } from "@/lib/hooks/usePlatformAnalytics";
import type { Shop, ShopEngagement } from "@/lib/api/shops";
import type { Product } from "@/lib/api/products";
import {
  BTN_SECONDARY,
  EmptyState,
  ErrorState,
  NUM,
  PageSkeleton,
  Section,
  StatStrip,
  TD,
  TH,
  formatCount,
} from "@/components/dashboard/ui";
import { useAppSession } from "@/lib/state";
import { canManageShopStorefront } from "@/lib/shop/storefront-access";

export default function ShopAnalyticsPage({ shop }: { shop: Shop }) {
  const session = useAppSession();
  const platformAnalytics = usePlatformAnalytics();
  const canManage = canManageShopStorefront(session, shop.id);
  const hydrated = session.hydrated;

  const [engagement, setEngagement] = useState<ShopEngagement | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [shopProfile, setShopProfile] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [planLocked, setPlanLocked] = useState(false);

  const load = useCallback(async () => {
    if (!session.isAuthenticated || !platformAnalytics.ready) return;
    setLoading(true);
    setError(null);
    setPlanLocked(false);
    try {
      const dash = await apiShops.getShopDashboard(shop.id);
      setEngagement(dash.engagement);
      setProducts(dash.products ?? []);
      setShopProfile(dash.shop as Shop);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.code === "plan_upgrade_required")) {
        setPlanLocked(true);
      } else if (err instanceof ApiError && err.code === "timeout") {
        setError("Analytics is taking too long to load. Try again in a moment.");
      } else {
        setError(platformActionMessage(err, "We couldn't load your analytics. Check your connection and try again."));
      }
    } finally {
      setLoading(false);
    }
  }, [shop.id, session.isAuthenticated, platformAnalytics.ready]);

  useEffect(() => {
    if (!hydrated) return;
    if (!canManage) {
      setLoading(false);
      return;
    }
    if (!platformAnalytics.ready) return;
    if (!platformAnalytics.enabled) {
      setLoading(false);
      return;
    }
    void load();
  }, [hydrated, canManage, load, platformAnalytics.ready, platformAnalytics.enabled]);

  const shopBars = useMemo(() => {
    const views = Number(
      engagement?.view_count ?? shopProfile?.view_count ?? 0
    );
    return [
      { name: "Times shown", value: products.reduce((n, p) => n + Number(p.impressions ?? 0), 0) },
      { name: "People reached", value: products.reduce((n, p) => n + Number(p.reach ?? 0), 0) },
      { name: "Page views", value: views },
      { name: "Likes", value: Number(engagement?.like_count ?? 0) },
      { name: "Followers", value: Number(engagement?.follower_count ?? 0) },
      { name: "WhatsApp taps", value: Number(engagement?.whatsapp_clicks ?? 0) },
      { name: "Messages", value: Number(engagement?.messages ?? 0) },
    ];
  }, [engagement, shopProfile, products]);

  const productViewRows = useMemo(() => {
    return [...products]
      .map((p) => ({
        name: p.title.length > 26 ? `${p.title.slice(0, 24)}…` : p.title,
        fullTitle: p.title,
        shown: Number(p.impressions ?? 0),
        reach: Number(p.reach ?? 0),
        views: Number(p.view_count ?? 0),
        likes: Number(p.like_count ?? 0),
        whatsapp: Number(p.whatsapp_clicks ?? 0),
        messages: Number(p.messages ?? 0),
      }))
      .sort((a, b) => b.shown - a.shown || b.views - a.views)
      .slice(0, 16);
  }, [products]);

  if (!hydrated) return <PageSkeleton stats label="Loading analytics…" />;

  if (!canManage) {
    return (
      <EmptyState
        message="Only the shop owner can see these analytics. Sign in with the owner's account."
        action={
          <Link href={`/shops/${shop.slug}`} className={BTN_SECONDARY}>
            Back to shop
          </Link>
        }
      />
    );
  }

  if (platformAnalytics.ready && !platformAnalytics.enabled) {
    return <EmptyState message="Analytics is turned off right now." />;
  }

  if (planLocked) {
    return (
      <EmptyState
        message="Shop analytics isn't included in your plan."
        action={
          <Link href="/merchant/billing" className={BTN_SECONDARY}>
            See plans
          </Link>
        }
      />
    );
  }

  if (loading) return <PageSkeleton stats label="Loading analytics…" />;

  return (
    <div>
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      <StatStrip items={shopBars.map((row) => ({ label: row.name, value: formatCount(row.value) }))} />

      <Section title="Listings" description="Shown: each time a listing was on someone's screen for at least 1 second, in the last 30 days.">
        {productViewRows.length === 0 ? (
          <EmptyState agent="empty" message="No listings in this shop yet. Post one to start seeing numbers here." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-xs">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-subtle">
                <tr>
                  <th className={TH}>Listing</th>
                  <th className={`${TH} text-right`}>Shown</th>
                  <th className={`${TH} hidden text-right sm:table-cell`}>People</th>
                  <th className={`${TH} text-right`}>Views</th>
                  <th className={`${TH} hidden text-right sm:table-cell`}>Likes</th>
                  <th className={`${TH} text-right`}>WhatsApp</th>
                  <th className={`${TH} hidden text-right sm:table-cell`}>Messages</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {productViewRows.map((r) => (
                  <tr key={r.fullTitle} className="transition-colors hover:bg-surface-subtle">
                    <td className={`${TD} max-w-[12rem] truncate font-medium`} title={r.fullTitle}>
                      {r.fullTitle}
                    </td>
                    <td className={`${TD} ${NUM}`}>{formatCount(r.shown)}</td>
                    <td className={`${TD} ${NUM} hidden sm:table-cell`}>{formatCount(r.reach)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCount(r.views)}</td>
                    <td className={`${TD} ${NUM} hidden sm:table-cell`}>{formatCount(r.likes)}</td>
                    <td className={`${TD} ${NUM}`}>{formatCount(r.whatsapp)}</td>
                    <td className={`${TD} ${NUM} hidden sm:table-cell`}>{formatCount(r.messages)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
