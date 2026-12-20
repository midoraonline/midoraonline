"use client";

import Link from "next/link";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { useCallback, useEffect, useState } from "react";

import { apiShops, apiProducts } from "@/lib/api";
import type { Shop, Verification } from "@/lib/api/shops";
import type { Product } from "@/lib/api/products";
import { useRealtimeTable } from "@/lib/realtime/hooks";
import { platformActionMessage } from "@/lib/platformMessages";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  EmptyState,
  ErrorState,
  LIST,
  Section,
  StatStrip,
  StatusDot,
  formatCount as fmt,
} from "@/components/dashboard/ui";

type Props = {
  shopId: string;
  initialShop: Shop;
  initialProducts: Product[];
  initialVerification: Verification | null;
};

export default function ShopOverviewClient({
  shopId,
  initialShop,
  initialProducts,
  initialVerification,
}: Props) {
  const [shop, setShop] = useState<Shop>(initialShop);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [verification, setVerification] = useState<Verification | null>(initialVerification);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!shopId) return;
    setError(null);
    try {
      const [s, p, v] = await Promise.all([
        apiShops.getShop(shopId),
        apiProducts.listShopProducts(shopId, { includeUnpublished: true }).catch(() => ({ items: [] as Product[] })),
        apiShops.getVerification(shopId).catch(() => null),
      ]);
      setShop(s);
      setProducts(p.items ?? []);
      setVerification(v);
    } catch (err) {
      setError(platformActionMessage(err, "We couldn't load this shop. Try again."));
    }
  }, [shopId]);

  useEffect(() => { void load(); }, [load]);

  useRealtimeTable(
    { table: "products", channel: `merchant-shop-${shopId}` },
    () => {
      void load();
    },
  );

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  // Only the ID step is nudged; business and professional badges stay optional extras.
  const idStatus = verification?.badges?.includes("identity_verified") ? "verified" : verification?.stage2_status ?? "unverified";
  const unverified = verification && idStatus !== "verified" && idStatus !== "pending";

  return (
    <div>
      {unverified ? (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface py-2 pl-2 pr-4 shadow-xs">
          <div className="flex min-w-0 flex-1 basis-72 items-center gap-3">
            <MidoraAgent pose="security-shield" className="size-16 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Verify your ID to get the ID verified badge</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Have your national ID, passport or driving permit, and take a selfie holding it. We check it in about 1 working day.
              </p>
            </div>
          </div>
          <Link href={`/merchant/shops/${shopId}/verification`} className={BTN_SECONDARY}>
            {idStatus === "submitted" ? "Send ID for review" : idStatus === "rejected" ? "Fix ID details" : "Verify your ID"}
          </Link>
        </div>
      ) : null}

      <StatStrip
        items={[
          { label: "Views", value: fmt(shop.view_count) },
          { label: "Followers", value: fmt(shop.follower_count) },
          { label: "Likes", value: fmt(shop.like_count) },
          { label: "Listings", value: fmt(products.length) },
        ]}
      />

      <Section
        title="Recent listings"
        action={
          <div className="flex items-center gap-3">
            <Link href={`/merchant/shops/${shopId}/catalog`} className="text-sm text-muted hover:text-foreground">
              Catalogue
            </Link>
            <Link href={`/merchant/shops/${shopId}/catalog?openAdd=true`} className={BTN_PRIMARY}>
              Post a listing
            </Link>
          </div>
        }
      >
        {products.length === 0 ? (
          <EmptyState agent="empty" message="No listings in this shop yet. Post one to show it on your shop page." />
        ) : (
          <ul className={LIST}>
            {products.slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.title}</span>
                  <span className="block text-xs tabular-nums text-muted">
                    {p.price_ugx != null ? `UGX ${fmt(p.price_ugx)}` : "No price set"}
                  </span>
                </span>
                <StatusDot tone={p.is_published ? "ok" : "neutral"}>{p.is_published ? "Live" : "Draft"}</StatusDot>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
