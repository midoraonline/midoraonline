import { describe, expect, it } from "vitest";

import type { Product } from "@/lib/api/products";
import { listingSchema } from "@/lib/seo/schema";

const shop = { id: "s1", name: "Nakato Phones", slug: "nakato-phones", is_active: true, trust_score: 4, available_now: true, location: "Ntinda" };
const base = (over: Partial<Product>): Product =>
  ({ id: "p1", shop_id: "s1", title: "Samsung A15", description: "Clean phone, 128GB.", created_at: "2026-12-01T08:00:00Z", shop, ...over }) as Product;
const url = "https://www.midoraonline.com/products/samsung-a15--p1";

describe("listingSchema", () => {
  it("describes a priced product as a Product with a UGX offer", () => {
    // Act
    const s = listingSchema(base({ item_type: "product", price_ugx: 650000, stock_quantity: 2, listing_meta: { condition: "used", brand: "Samsung" } }), url);

    // Assert
    expect(s).toMatchObject({
      "@type": "Product",
      name: "Samsung A15",
      brand: { name: "Samsung" },
      offers: { price: 650000, priceCurrency: "UGX", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/UsedCondition" },
    });
  });

  it("leaves the offer out when the price is 'ask for price'", () => {
    // Act
    const s = listingSchema(base({ item_type: "product", price_ugx: 0 }), url);

    // Assert
    expect(s).not.toHaveProperty("offers");
  });

  it("marks fully remote jobs as telecommute for Uganda", () => {
    // Act
    const s = listingSchema(base({ item_type: "job", listing_meta: { opportunity_kind: "job", work_mode: "remote", employment_type: "Full-time" } }), url);

    // Assert
    expect(s).toMatchObject({ "@type": "JobPosting", jobLocationType: "TELECOMMUTE", employmentType: ["FULL_TIME"], applicantLocationRequirements: { name: "Uganda" } });
  });

  it("never marks up 'looking for work' posts or closed jobs as JobPosting", () => {
    // Act / Assert
    expect(listingSchema(base({ item_type: "job", listing_meta: { intent: "seeking" } }), url)).toBeNull();
    expect(listingSchema(base({ item_type: "job", listing_meta: { opportunity_kind: "job", deadline: "2020-01-01" } }), url)).toBeNull();
  });
});
