"use client";

import ProductCard, { type ProductCardData } from "@/components/productcard";
import { isVideoUrl } from "@/lib/api/products";
import type { Shop } from "@/lib/api/shops";
import type { ListingDraft } from "@/lib/schemas/listingForm";

const amount = (raw: string) => Number(String(raw).replace(/[^0-9.]/g, "")) || 0;

/** The draft as the feed card will show it. The id is empty, so no impressions are tracked. */
function previewCardData(draft: ListingDraft, shop: Shop | null, sellerName: string | null): ProductCardData {
  const price = amount(draft.price_ugx);
  const sale = amount(draft.sale_price);
  const discounted = draft.kind !== "opportunity" && sale > 0 && sale < price;
  const media = draft.image_urls.map((u) => u.trim()).filter(Boolean);
  const photos = media.filter((u) => !isVideoUrl(u));
  // Buyers only get the WhatsApp button for a verified number.
  const whatsapp = shop?.whatsapp_verified && shop.whatsapp_number?.trim() ? shop.whatsapp_number : null;
  const location = typeof shop?.location === "string" ? shop.location : (shop?.location?.display ?? null);
  return {
    id: "",
    slug: "",
    title: draft.title.trim() || "Your listing title",
    priceUGX: price,
    originalPriceUGX: discounted ? price : undefined,
    discountPriceUGX: discounted ? sale : null,
    imageUrls: photos,
    hasVideo: media.length > photos.length,
    shopLogoUrl: shop?.logo_url ?? undefined,
    shopWhatsApp: whatsapp,
    sellerId: shop?.owner_id ?? "preview",
    shop: {
      id: shop?.id ?? "",
      name: shop?.name ?? sellerName ?? "Your name",
      slug: shop?.slug ?? "",
      trust_badges: shop?.trust_badges,
      location,
      is_personal: shop ? Boolean(shop.is_personal) : true,
      seller_name: shop?.seller_name ?? sellerName,
      joined_at: shop?.joined_at,
      last_active_at: new Date().toISOString(),
    },
    category: draft.category || null,
    location_name: draft.location_name.trim() || null,
    item_type: draft.kind,
    negotiable: draft.is_negotiable,
    listing_meta: draft.meta as Record<string, unknown>,
    updated_at: new Date().toISOString(),
    likeCount: 0,
    isLiked: false,
  };
}

/** Desktop side preview in the post form: the real feed card, so colours and the WhatsApp button match the live listing. */
export default function ListingPreviewCard({
  draft,
  shop,
  sellerName,
}: {
  draft: ListingDraft;
  shop: Shop | null;
  sellerName: string | null;
}) {
  return (
    // inert: looks real, but nothing in the preview can be tapped or focused.
    <div inert className="select-none">
      <ProductCard product={previewCardData(draft, shop, sellerName)} />
    </div>
  );
}
