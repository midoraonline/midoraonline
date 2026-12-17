import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/footer";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopHeroActionBar from "@/components/shop/ShopHeroActionBar";
import ShopPageEffects from "@/components/shop/ShopPageEffects";
import ShopChatWidget from "@/components/shopChatWidget";
import { shopAgentThemeVars } from "@/components/agent/agentTheme";
import { locationDisplay } from "@/components/shop/shopUtils";
import { getShopBySlug, getShopBySlugForMetadata, listShopProducts } from "@/lib/api/server";
import { isOnlineLocation } from "@/lib/listingLocation";
import { productPageSlug } from "@/lib/productUrl";
import JsonLd from "@/lib/seo/JsonLd";
import { breadcrumbSchema, shopSchema } from "@/lib/seo/schema";
import { metaDescription, NOINDEX, SITE, SITE_LOGO } from "@/lib/seo/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const slugParts = Array.isArray(slug) ? slug : slug ? [slug] : [];
  // Soft-fail on upstream 5xx so metadata blips don't crash the RSC tree.
  const shop = await getShopBySlugForMetadata(slugParts[0] ?? "");

  if (!shop) return { title: "Shop not found", robots: NOINDEX };

  if (slugParts[1] === "analytics" || slugParts[1] === "edit") {
    return {
      title: `${slugParts[1] === "edit" ? "Edit shop" : "Analytics"} — ${shop.name}`,
      description: `Shop and listing stats for ${shop.name} on Midora Online.`,
      robots: NOINDEX,
    };
  }

  const shown = locationDisplay(shop.location);
  const place = isOnlineLocation(shown) ? "" : shown;
  const title = place ? `${shop.name}, ${place}` : shop.name;
  const description = metaDescription(
    shop.description ?? shop.about,
    `See listings from ${shop.name}${place ? ` in ${place}` : ""} on Midora Online. Contact the seller on WhatsApp or chat.`,
  );
  const url = `${SITE}/shops/${shop.slug}`;
  const images = shop.logo_url ? [{ url: shop.logo_url, alt: shop.name }] : [{ url: SITE_LOGO, alt: "Midora Online" }];

  return {
    title,
    description,
    keywords: [
      shop.name,
      shop.category ?? "",
      locationDisplay(shop.location),
      "Midora Online",
      "Uganda",
      "online shop",
      "Africa",
    ].filter(Boolean),
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Midora Online",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((i) => i.url),
    },
    alternates: { canonical: url },
  };
}

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const slugParts = Array.isArray(slug) ? slug : slug ? [slug] : [];
  const shop = await getShopBySlug(slugParts[0] ?? "");

  if (!shop) notFound();

  const subPage = slugParts[1];
  const isEditRoute = subPage === "edit";
  const isAnalyticsRoute = subPage === "analytics";
  const isManagementRoute = isEditRoute || isAnalyticsRoute;
  const skipShopViewPing = isManagementRoute;

  // Fetch products for the hero carousel (same React.cache call as the page —
  // no extra network round-trip is made). Management routes don't need them.
  const heroProducts = !isManagementRoute ? await listShopProducts(shop.id) : [];

  const listingPaths = heroProducts.map((p) => `/products/${productPageSlug(p)}`);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground" style={shopAgentThemeVars(shop)}>
      {!isManagementRoute ? (
        <JsonLd
          data={[
            shopSchema({ ...shop, location: isOnlineLocation(locationDisplay(shop.location)) ? null : locationDisplay(shop.location), description: shop.description ?? shop.about ?? null }, listingPaths),
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Shops", path: "/shops" },
              { name: shop.name, path: `/shops/${shop.slug}` },
            ]),
          ]}
        />
      ) : null}
      {!skipShopViewPing ? <ShopPageEffects shopId={shop.id} /> : null}
      <AnnouncementBar />
      <Navbar shopLogoUrl={shop.logo_url} shopName={shop.name} />
      {!isManagementRoute ? (
        <>
          <ShopHeader
            shop={shop}
            products={heroProducts}
            backHref="/shops"
            backLabel="All shops"
          />
          <ShopHeroActionBar
            shopId={shop.id}
            shopSlug={shop.slug}
            shopName={shop.name}
            shopLogoUrl={shop.logo_url}
            initialLiked={shop.viewer_liked_shop}
            initialFollowed={shop.viewer_following}
            initialLikeCount={shop.like_count}
            initialFollowerCount={shop.follower_count}
          />
        </>
      ) : null}
      <main className="flex-1">
        <div className="dm-container pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12">
          {children}
        </div>
      </main>
      <Footer />
      {!isManagementRoute ? (
        <ShopChatWidget shopId={shop.id} shopName={shop.name} />
      ) : null}
    </div>
  );
}
