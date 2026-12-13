import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/lib/seo/JsonLd";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { absoluteUrl, categoryChildren, categoryParents, categoryPath } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "All categories",
  description: "Browse every category on Midora Online: phones, fashion, food, property, cars, services, jobs and more, from sellers across Uganda.",
  alternates: { canonical: absoluteUrl("/categories") },
};

export default function CategoriesIndex() {
  const parents = categoryParents();
  return (
    <div className="space-y-6">
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Categories", path: "/categories" }])} />
      <header className="space-y-1.5">
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">All categories</h1>
        <p className="text-sm text-muted">Pick a category to see what sellers across Uganda are offering.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {parents.map((p) => (
          <section key={p.slug} className="rounded-xl border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold">
              <Link href={categoryPath(p.slug)} className="hover:underline">{p.label}</Link>
            </h2>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted">
              {categoryChildren(p.slug).map((c) => (
                <li key={c.slug}>
                  <Link href={categoryPath(c.slug)} className="hover:text-foreground hover:underline">{c.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
