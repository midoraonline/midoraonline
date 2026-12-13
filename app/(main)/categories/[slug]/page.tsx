import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import ProductCard, { productCardSlotClass } from "@/components/productcard";
import { browseProductGridClass } from "@/lib/browseCategories";
import { CATEGORY_PAGE_SIZE, loadCategoryPage } from "@/lib/seo/categoryFeed";
import JsonLd from "@/lib/seo/JsonLd";
import { breadcrumbSchema, itemListSchema } from "@/lib/seo/schema";
import { absoluteUrl, categoryBySlug, categoryChildren, categoryPath, NOINDEX } from "@/lib/seo/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

const pageOf = (raw: string | undefined) => Math.max(1, Math.min(50, Math.trunc(Number(raw)) || 1));

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const cat = categoryBySlug(slug);
  if (!cat) return { title: "Category not found", robots: NOINDEX };
  const page = pageOf(rawPage);
  const { products, total } = await loadCategoryPage(cat.label, page);
  const path = `${categoryPath(slug)}${page > 1 ? `?page=${page}` : ""}`;
  const title = `${cat.label} in Uganda${page > 1 ? ` (page ${page})` : ""}`;
  const description = `Find ${total > 0 ? `${total} ` : ""}${cat.label.toLowerCase()} listings from sellers across Uganda. Compare prices and contact sellers directly on WhatsApp or chat.`;
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: { title, description, url: absoluteUrl(path), type: "website", images: products[0]?.imageUrl ? [{ url: products[0].imageUrl, alt: cat.label }] : undefined },
    // Empty category pages are thin content: keep them out of the index until listings arrive.
    ...(products.length === 0 ? { robots: NOINDEX } : {}),
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const cat = categoryBySlug(slug);
  if (!cat) notFound();
  const page = pageOf(rawPage);
  const parent = cat.parent_slug ? categoryBySlug(cat.parent_slug) : null;
  const subs = categoryChildren(cat.parent_slug ?? cat.slug);
  const { products, total, hasMore } = await loadCategoryPage(cat.label, page);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Categories", path: "/categories" },
    ...(parent ? [{ name: parent.label, path: categoryPath(parent.slug) }] : []),
    { name: cat.label, path: categoryPath(cat.slug) },
  ];

  return (
    <div className="space-y-5">
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "CollectionPage", name: `${cat.label} in Uganda`, url: absoluteUrl(categoryPath(cat.slug)), inLanguage: "en-UG" },
          itemListSchema(`${cat.label} in Uganda`, products.map((p) => `/products/${p.slug}`)),
          breadcrumbSchema(crumbs),
        ]}
      />
      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        {crumbs.slice(0, -1).map((c) => (
          <span key={c.path}>
            <Link href={c.path} className="hover:underline">{c.name}</Link>
            <span aria-hidden> / </span>
          </span>
        ))}
        <span className="text-foreground">{cat.label}</span>
      </nav>
      <header className="space-y-1.5">
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">{cat.label} in Uganda</h1>
        <p className="max-w-2xl text-sm text-muted">
          {total > 0 ? `${total} ${total === 1 ? "listing" : "listings"}` : "Listings"} from sellers across Uganda. Compare prices, then
          contact the seller on WhatsApp or chat. Meet in a safe public place and check the item before you pay.
        </p>
      </header>
      {subs.length ? (
        <ul className="flex flex-wrap gap-2" aria-label={`Types of ${(parent ?? cat).label}`}>
          {subs.map((s) => (
            <li key={s.slug}>
              <Link
                href={categoryPath(s.slug)}
                aria-current={s.slug === cat.slug ? "page" : undefined}
                className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs ${s.slug === cat.slug ? "border-accent bg-accent/10 font-medium" : "border-border hover:bg-surface-subtle"}`}
              >
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {products.length ? (
        <div className={browseProductGridClass}>
          {products.map((p, i) => (
            <div key={p.id} className={`${productCardSlotClass(p)} rounded-xl`}>
              <ProductCard product={p} impressionPosition={(page - 1) * CATEGORY_PAGE_SIZE + i + 1} imagePriority={i < 4} />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-sm">
          <p>No {cat.label.toLowerCase()} listings yet.</p>
          <p className="mt-1 text-muted">
            Selling something like this? <Link href="/post-item" className="font-medium text-[color:var(--accent)] hover:underline">Post it for free</Link>.
          </p>
        </div>
      )}
      {page > 1 || hasMore ? (
        <nav aria-label="More pages" className="flex justify-between text-sm">
          {page > 1 ? <Link rel="prev" href={`${categoryPath(cat.slug)}${page > 2 ? `?page=${page - 1}` : ""}`} className="hover:underline">← Newer page</Link> : <span />}
          {hasMore ? <Link rel="next" href={`${categoryPath(cat.slug)}?page=${page + 1}`} className="hover:underline">More listings →</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
