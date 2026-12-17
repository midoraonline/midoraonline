import Link from "next/link";
import { notFound } from "next/navigation";
import EditShopForm from "@/components/shop/EditShopForm";
import ShopAnalyticsPage from "@/components/shop/ShopAnalyticsPage";
import ShopProductGridRealtime from "@/components/shop/ShopProductGridRealtime";
import ShopTabs from "@/components/shop/ShopTabs";
import ShopReviews from "@/components/shop/ShopReviews";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import OpenAgentChatButton from "@/components/agent/OpenAgentChatButton";
import { VerifiedIcon } from "@/components/icons/VerifiedIcon";
import ShopHoursStatus from "@/components/shop/ShopHoursStatus";
import {
  filterDuplicateContacts,
  locationDisplay,
  verifiedWhatsapp,
} from "@/components/shop/shopUtils";
import { describeShopHours } from "@/lib/shopHours";
import { resolveShopTrustLevel } from "@/lib/productCardMap";
import { getShopBySlug, listShopProducts } from "@/lib/api/server";

export default async function ShopDetails({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const slugValue = Array.isArray(slug) ? slug[0] : slug;
  const isEditRoute = Array.isArray(slug) && slug[1] === "edit";
  const isAnalyticsRoute = Array.isArray(slug) && slug[1] === "analytics";

  const shop = await getShopBySlug(slugValue);

  if (!shop) return notFound();

  if (isEditRoute) {
    return <EditShopForm shop={shop} />;
  }

  if (isAnalyticsRoute) {
    return <ShopAnalyticsPage shop={shop} />;
  }

  const items = await listShopProducts(shop.id);
  const publishedCount = items.filter(
    (p) => p.is_published !== false && (!p.status || p.status === "active"),
  ).length;

  const desc = (shop.description ?? "").trim();
  const about = (shop.about ?? "").trim();
  const showAboutSection = Boolean(about && about !== desc);

  const whatsapp = verifiedWhatsapp(shop);
  const extraContacts = filterDuplicateContacts(shop);

  const location = locationDisplay(shop.location);
  const socials = shop.social_links?.filter((s) => s.url?.trim()) ?? [];
  const hasContactBody =
    Boolean(shop.shop_email?.trim()) ||
    Boolean(whatsapp) ||
    extraContacts.length > 0 ||
    socials.length > 0 ||
    Boolean(location) ||
    Boolean(
      describeShopHours(shop).status ||
        shop.availability ||
        shop.availability_text,
    );

  const productsSection = (
    <>
      <div className="mb-4 flex items-baseline justify-between gap-3 sm:mb-5">
        <h2 className="font-display text-lg font-semibold tracking-tight sm:text-xl">
          {shop.shop_type === "service" ? "Services" : "All listings"}
        </h2>
        {publishedCount > 0 ? (
          <p className="shrink-0 text-xs tabular-nums text-muted sm:text-sm">
            {publishedCount}
          </p>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted">
          {shop.name} hasn&apos;t posted any listings yet. Follow this shop to see new ones.
        </p>
      ) : null}

      <ShopProductGridRealtime
        shop={{
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          verified: resolveShopTrustLevel(shop.trust_badges) !== "registered",
          logoUrl: shop.logo_url ?? null,
          whatsappNumber: whatsapp,
          category: shop.category ?? null,
          ownerId: shop.owner_id ?? null,
          trust_badges: shop.trust_badges ?? null,
        }}
        initialProducts={items}
      />
    </>
  );

  const aboutSection = showAboutSection ? (
    <div className="space-y-3">
      <h2 className="font-display text-lg font-semibold tracking-tight sm:text-xl">
        About {shop.name}
      </h2>
      <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        {about}
      </p>
    </div>
  ) : null;

  const contactsSection = hasContactBody ? (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-semibold tracking-tight sm:text-xl">
        Contact
      </h2>
      <ul className="max-w-lg space-y-3 text-sm">
        {whatsapp ? (
          <li className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
              WhatsApp
            </span>
            <span className="min-w-0 break-words text-foreground">
              {whatsapp}
              <VerifiedIcon className="ml-1.5 inline align-text-bottom !text-sm text-accent" label="Verified" />
            </span>
          </li>
        ) : null}
        {shop.shop_email?.trim() ? (
          <li className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
              Email
            </span>
            <a
              href={`mailto:${shop.shop_email.trim()}`}
              className="min-w-0 break-words text-accent hover:underline"
            >
              {shop.shop_email.trim()}
            </a>
          </li>
        ) : null}
        {location ? (
          <li className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
              Location
            </span>
            <span className="min-w-0 break-words text-foreground">{location}</span>
          </li>
        ) : null}
        {shop.availability || shop.availability_text || shop.is_open_now != null || shop.next_change ? (
          <li className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-3">
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
              Hours
            </span>
            <ShopHoursStatus
              availability={shop.availability}
              availabilityText={shop.availability_text}
              isOpenNow={shop.is_open_now}
              nextChange={shop.next_change}
            />
          </li>
        ) : null}
        {extraContacts.map((c, i) => {
          const digits = c.value.replace(/\D/g, "");
          return (
            <li
              key={i}
              className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3"
            >
              <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
                {c.label || "Phone"}
              </span>
              <a href={`tel:+${digits}`} className="min-w-0 break-words text-accent hover:underline">
                {c.value}
              </a>
            </li>
          );
        })}
        {socials.map((s, i) => (
          <li
            key={`social-${i}`}
            className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3"
          >
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted">
              {s.platform ?? "Social"}
            </span>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 break-all text-accent hover:underline"
            >
              {s.url}
            </a>
          </li>
        ))}
      </ul>
      <p className="max-w-lg text-xs text-muted">
        Stay safe: meet in a public place and see the item before you pay. Don&apos;t send money in advance.
      </p>
    </div>
  ) : null;

  const conciergeSection = (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <MidoraAgent pose="headset-active" className="size-24 shrink-0 sm:size-28" />
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold tracking-tight sm:text-xl">
            Need help?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Ask the {shop.name} AI assistant about listings, prices, stock
            or delivery. It&apos;s waiting in the chat button at the bottom right.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <OpenAgentChatButton label="Chat with the assistant" />
        <Link href="/policies" className="dm-btn dm-btn-ghost">
          Read Midora policies
        </Link>
      </div>
    </div>
  );

  return (
    <ShopTabs
      products={productsSection}
      about={aboutSection}
      contacts={contactsSection}
      reviews={<ShopReviews shopId={shop.id} />}
      concierge={conciergeSection}
      shopSlug={shop.slug}
      shopId={shop.id}
    />
  );
}
