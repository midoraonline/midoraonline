import { absoluteUrl, categoryChildren, categoryParents, categoryPath, SITE_NAME } from "@/lib/seo/site";

export const revalidate = 86400;

/** Plain guide for AI assistants (llmstxt.org format): what Midora is and where the useful pages are. */
export function GET() {
  const categories = categoryParents()
    .map((p) => {
      const subs = categoryChildren(p.slug).map((c) => c.label).join(", ");
      return `- [${p.label}](${absoluteUrl(categoryPath(p.slug))}): ${subs}`;
    })
    .join("\n");
  const body = `# ${SITE_NAME}

> ${SITE_NAME} is an online marketplace in Uganda. People buy and sell products, offer and find services, and post and find jobs and other opportunities. Buyers contact sellers directly on WhatsApp, by phone or in chat. Prices are in Ugandan shillings (UGX). Most buyers pay with mobile money or cash.

## How it works
- Each listing page shows the price, place, photos, the seller's shop and how to contact them.
- Listing URLs look like ${absoluteUrl("/products/{title}--{id}")}. Shop URLs look like ${absoluteUrl("/shops/{shop}")}.
- Search: ${absoluteUrl("/?q={words}")}
- Midora does not hold payments. Buyers should meet in a safe public place and check items before paying.

## Main pages
- [Home: newest and best listings](${absoluteUrl("/")})
- [All categories](${absoluteUrl("/categories")})
- [Shops](${absoluteUrl("/shops")})
- [About ${SITE_NAME}](${absoluteUrl("/aboutus")})
- [Contact](${absoluteUrl("/contactus")})

## Categories
${categories}

## Optional
- [Sitemap](${absoluteUrl("/sitemap.xml")})
- [Terms and conditions](${absoluteUrl("/termsandconditions")})
- [Policies](${absoluteUrl("/policies")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
