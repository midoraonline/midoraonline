"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PiArrowRightBold, PiStorefrontFill } from "react-icons/pi";
import ProductSearchBar from "@/components/browse/ProductSearchBar";

/** Home strip: listing search with the "Open your shop" CTA tucked on the right. */
export default function GuestGetNoticedBanner({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (term: string) => void;
}) {
  const [draft, setDraft] = useState(query);

  // Keep the box in step when the search changes elsewhere (URL, "Clear search").
  useEffect(() => {
    setDraft(query);
  }, [query]);

  return (
    <ProductSearchBar
      variant="banner"
      value={draft}
      onChange={(next) => {
        setDraft(next);
        // Clearing the box also clears the results.
        if (!next.trim() && query) onSearch("");
      }}
      onSubmit={onSearch}
      placeholder="Search products, services, jobs…"
      ariaLabel="Search listings"
      className="mb-2.5 sm:mb-3"
      trailing={
        <Link
          href="/open-shop"
          data-tour="open-shop"
          className="dm-focus group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent pl-1.5 pr-3 text-xs font-semibold text-white shadow-sm shadow-accent/30 transition-all hover:bg-accent-hover hover:shadow-md active:scale-95 sm:h-10 sm:text-[13px]"
        >
          <span className="grid size-6 place-items-center rounded-full bg-white/20 sm:size-7">
            <PiStorefrontFill className="size-3.5" aria-hidden />
          </span>
          <span className="whitespace-nowrap">
            Open <span className="hidden sm:inline">your </span>shop
          </span>
          <PiArrowRightBold
            className="hidden size-3 transition-transform group-hover:translate-x-0.5 sm:block"
            aria-hidden
          />
        </Link>
      }
    />
  );
}
