import type { Product } from "@/lib/api/products";
import { productImageUrls, productIsDiscounted, productPriceUgx } from "@/lib/api/products";
import { normalizeListingKind, parseListingMeta, type ListingMeta } from "@/lib/listingMeta";
import { isOnlineLocation } from "@/lib/listingLocation";
import { absoluteUrl, SITE, SITE_LOGO, SITE_NAME } from "@/lib/seo/site";

type Json = Record<string, unknown>;
type Crumb = { name: string; path: string };

const UG = { "@type": "Country", name: "Uganda" } as const;
const clean = (o: Json): Json => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function organizationSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE}/#organization`,
    name: SITE_NAME,
    url: SITE,
    logo: SITE_LOGO,
    areaServed: UG,
    description: "Online marketplace in Uganda for products, services, jobs and opportunities. Buyers contact sellers directly on WhatsApp or chat.",
  };
}

export function websiteSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE}/#website`,
    name: SITE_NAME,
    url: SITE,
    inLanguage: "en-UG",
    publisher: { "@id": `${SITE}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE}/?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(crumbs: Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
  };
}

export function itemListSchema(name: string, urls: string[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: urls.length,
    itemListElement: urls.map((url, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(url) })),
  };
}

const CONDITION: Record<string, string> = {
  new: "https://schema.org/NewCondition",
  like_new: "https://schema.org/UsedCondition",
  used: "https://schema.org/UsedCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
};

function place(location: string | null): Json | undefined {
  if (!location || isOnlineLocation(location)) return undefined;
  return { "@type": "Place", name: location, address: { "@type": "PostalAddress", addressLocality: location, addressCountry: "UG" } };
}

function seller(p: Product): Json | undefined {
  const shop = p.shop;
  if (!shop?.name) return undefined;
  return clean({
    "@type": shop.is_personal ? "Person" : "Organization",
    name: shop.is_personal ? shop.seller_name || shop.name : shop.name,
    url: shop.slug ? absoluteUrl(`/shops/${shop.slug}`) : undefined,
  });
}

function rating(p: Product): Json | undefined {
  const count = p.review_count ?? 0;
  if (count < 1 || !p.average_rating) return undefined;
  return { "@type": "AggregateRating", ratingValue: Number(p.average_rating.toFixed(1)), reviewCount: count, bestRating: 5, worstRating: 1 };
}

function productSchema(p: Product, url: string, meta: ListingMeta, location: string | null): Json {
  const price = productPriceUgx(p);
  const stock = p.stock_quantity;
  const offer =
    price > 0
      ? clean({
          "@type": "Offer",
          url,
          price,
          priceCurrency: "UGX",
          availability: stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          itemCondition: meta.condition ? CONDITION[meta.condition] : undefined,
          priceValidUntil: productIsDiscounted(p) && p.discount_expires_at ? p.discount_expires_at.slice(0, 10) : undefined,
          seller: seller(p),
          areaServed: place(location) ?? UG,
        })
      : undefined;
  return clean({
    "@type": "Product",
    name: p.title,
    sku: p.id,
    category: p.category ?? undefined,
    brand: text(meta.brand) ? { "@type": "Brand", name: text(meta.brand) } : undefined,
    model: text(meta.model) || undefined,
    color: text(meta.color) || undefined,
    offers: offer,
    aggregateRating: rating(p),
  });
}

function serviceSchema(p: Product, url: string, meta: ListingMeta, location: string | null): Json {
  const price = productPriceUgx(p);
  const areas = (meta.service_areas ?? []).filter(Boolean).map((a) => ({ "@type": "Place", name: a }));
  return clean({
    "@type": "Service",
    name: p.title,
    serviceType: p.category ?? undefined,
    provider: seller(p),
    areaServed: areas.length ? areas : (place(location) ?? UG),
    offers: price > 0 ? { "@type": "Offer", price, priceCurrency: "UGX", url } : undefined,
    aggregateRating: rating(p),
  });
}

const EMPLOYMENT: [RegExp, string][] = [
  [/full/i, "FULL_TIME"],
  [/part/i, "PART_TIME"],
  [/contract|consult|freelance/i, "CONTRACTOR"],
  [/temp|casual|gig/i, "TEMPORARY"],
  [/intern|attach/i, "INTERN"],
  [/volunt/i, "VOLUNTEER"],
];

/** Google allows JobPosting only for real, open vacancies: no "looking for work" posts, no closed ones. */
function jobSchema(p: Product, meta: ListingMeta, location: string | null): Json | null {
  const kind = meta.opportunity_kind;
  if (meta.intent === "seeking" || (kind && !["job", "internship", "gig", "maids"].includes(kind))) return null;
  const deadline = text(meta.deadline);
  const validThrough = /^\d{4}-\d{2}-\d{2}/.test(deadline) ? `${deadline.slice(0, 10)}T23:59:59+03:00` : undefined;
  if (validThrough && new Date(validThrough).getTime() < Date.now()) return null;
  const empText = `${meta.employment_type ?? ""} ${meta.employment ?? ""} ${kind === "internship" ? "intern" : ""}`;
  const employmentType = EMPLOYMENT.filter(([re]) => re.test(empText)).map(([, v]) => v);
  const remote = meta.work_mode === "remote" || isOnlineLocation(location);
  const price = productPriceUgx(p);
  const org = text(meta.organisation) || p.shop?.name;
  return clean({
    "@type": "JobPosting",
    title: p.title,
    description: p.description?.trim() || p.title,
    datePosted: p.created_at ?? undefined,
    validThrough,
    employmentType: employmentType.length ? employmentType : undefined,
    hiringOrganization: org ? clean({ "@type": "Organization", name: org, sameAs: p.shop?.slug ? absoluteUrl(`/shops/${p.shop.slug}`) : undefined }) : undefined,
    jobLocation: remote ? undefined : place(location) ?? { "@type": "Place", address: { "@type": "PostalAddress", addressCountry: "UG" } },
    jobLocationType: remote ? "TELECOMMUTE" : undefined,
    applicantLocationRequirements: remote ? UG : undefined,
    baseSalary:
      price > 0 && meta.compensation !== "unpaid"
        ? { "@type": "MonetaryAmount", currency: "UGX", value: { "@type": "QuantitativeValue", value: price, unitText: "MONTH" } }
        : undefined,
    identifier: { "@type": "PropertyValue", name: SITE_NAME, value: p.id },
  });
}

/** The main schema.org entity for a listing page: Product, Service or JobPosting. */
export function listingSchema(p: Product, url: string): Json | null {
  const meta = parseListingMeta(p.listing_meta);
  const location = p.location_name?.trim() || p.shop?.location?.trim() || null;
  const kind = normalizeListingKind(p.item_type);
  const base = { "@context": "https://schema.org", "@id": `${url}#listing`, url, description: p.description?.trim() || undefined, image: productImageUrls(p).slice(0, 6) };
  if (kind === "opportunity") {
    const job = jobSchema(p, meta, location);
    return job ? clean({ ...base, ...job }) : null;
  }
  if (kind === "service") return meta.intent === "seeking" ? null : clean({ ...base, ...serviceSchema(p, url, meta, location) });
  return clean({ ...base, ...productSchema(p, url, meta, location) });
}

export function shopSchema(shop: { name: string; slug: string; description?: string | null; logo_url?: string | null; location?: string | null }, listingUrls: string[]): Json {
  const url = absoluteUrl(`/shops/${shop.slug}`);
  return clean({
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${url}#shop`,
    name: shop.name,
    url,
    description: shop.description?.trim() || undefined,
    logo: shop.logo_url || undefined,
    image: shop.logo_url || undefined,
    address: shop.location ? { "@type": "PostalAddress", addressLocality: shop.location, addressCountry: "UG" } : { "@type": "PostalAddress", addressCountry: "UG" },
    areaServed: UG,
    makesOffer: listingUrls.slice(0, 30).map((u) => ({ "@type": "Offer", url: absoluteUrl(u) })),
  });
}
