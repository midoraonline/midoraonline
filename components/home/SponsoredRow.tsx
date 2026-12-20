"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard, { type ProductCardData } from "@/components/productcard";

const ARROW =
  "dm-focus hidden size-8 place-items-center rounded-full border border-border bg-surface text-foreground shadow-xs transition-colors hover:bg-surface-muted md:grid";

/**
 * Sponsored listings above Home, in one row that slides sideways. Sellers paid for these places;
 * the API picks and orders them again each Home session, so they take turns.
 */
export default function SponsoredRow({ items }: { items: ProductCardData[] }) {
  const track = useRef<HTMLUListElement>(null);
  if (items.length === 0) return null;

  const slide = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section aria-labelledby="sponsored-row-title" className="mb-4">
      <div className="mb-2 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="sponsored-row-title" className="text-sm font-bold tracking-tight text-foreground">
            Sponsored
          </h2>
          <p className="text-[11px] text-muted sm:text-xs">Sellers pay to show these here. They change when you come back or tap Refresh.</p>
        </div>
        {/* Arrows sit in the header so they never cover a card; phones swipe. */}
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={() => slide(-1)} aria-label="Show previous sponsored listings" className={ARROW}>
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button type="button" onClick={() => slide(1)} aria-label="Show more sponsored listings" className={ARROW}>
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] sm:gap-3 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((card) => (
          <li key={card.id} className="w-40 shrink-0 snap-start sm:w-48 lg:w-52">
            <ProductCard product={card} layout="vertical" />
          </li>
        ))}
      </ul>
    </section>
  );
}
