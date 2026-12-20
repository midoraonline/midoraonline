"use client";

import Link from "next/link";
import { ArrowUp, Package } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FEED_STALE_EVENT, consumeFeedStale, consumedFeedStaleAt, feedStaleAt } from "@/lib/feedFreshness";

import FirstToPost from "@/components/home/FirstToPost";
import CategoryBrowseSection from "@/components/browse/CategoryBrowseSection";
import LocationPill from "@/components/browse/LocationPill";
import ProductFilters, {
  DEFAULT_FILTERS,
  type FilterState,
} from "@/components/browse/ProductFilters";
import SmartFilterPanel from "@/components/browse/SmartFilterPanel";
import ProductCard, { productCardSlotClass } from "@/components/productcard";
import type { ProductCardData } from "@/components/productcard";
import {
  browseProductGridClass,
  searchResultsGridClass,
  categoryFilterDisplayLabel,
  EMPTY_CATEGORY_FILTER,
  isCategoryFilterActive,
  type CategoryFilterSelection,
} from "@/lib/browseCategories";
import { catalogQueryActive, catalogQueryKey } from "@/lib/api/catalogFilters";
import { toCatalogQuery } from "@/lib/catalogQuery";
import { useProductSearch } from "@/lib/hooks/useProductSearch";
import GuestGetNoticedBanner from "@/components/home/GuestGetNoticedBanner";
import HomeAgentTour from "@/components/home/HomeAgentTour";
import SponsoredRow from "@/components/home/SponsoredRow";
import FeedRefreshButton from "@/components/home/FeedRefreshButton";
import DemandCapture, { NeedForm } from "@/components/home/DemandCapture";
import { ProductCardSkeleton } from "@/components/skeletons/Skeleton";
import { useAppSession } from "@/lib/state";
import { apiProducts } from "@/lib/api";
import { getNewListingCount, HOME_FEED_PAGE_SIZE } from "@/lib/api/products";
import { useBrowseArea } from "@/lib/hooks/useBrowseArea";
import { homeFeedProductToCard } from "@/lib/homeFeedCards";
import { publicSiteOrigin } from "@/lib/publicSite";
import { track } from "@/lib/analytics";
import type { ListingKind } from "@/lib/listingMeta";

const FEED_PAGE_SIZE = HOME_FEED_PAGE_SIZE;

function continuationFrom(
  count: number,
  hasMore?: boolean,
  cursor?: string | null,
): { hasMore: boolean; cursor: string | null } {
  const more = hasMore ?? count >= FEED_PAGE_SIZE;
  return {
    hasMore: more,
    cursor: cursor ?? (more ? "p:2" : null),
  };
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <Package className="size-8 text-muted/50" strokeWidth={1.5} aria-hidden />
      <p className="max-w-sm text-sm text-muted">{message}</p>
    </div>
  );
}

const NO_SPONSORED: ProductCardData[] = [];

type Props = {
  initialProducts: ProductCardData[];
  initialHasMore?: boolean;
  initialCursor?: string | null;
  initialSponsored?: ProductCardData[];
};

export default function HomeLanding({
  initialProducts,
  initialHasMore,
  initialCursor = null,
  initialSponsored = NO_SPONSORED,
}: Props) {
  const [sponsored, setSponsored] = useState(initialSponsored);
  const [products, setProducts] = useState(initialProducts);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterSelection>(EMPTY_CATEGORY_FILTER);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [feedRetry, setFeedRetry] = useState(0);
  const searchParams = useSearchParams();
  const session = useAppSession();
  const [query, setQuery] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [loadingMore, setLoadingMore] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const browse = useBrowseArea();
  const initialContinuation = continuationFrom(
    initialProducts.length,
    initialHasMore,
    initialCursor,
  );
  const [hasMore, setHasMore] = useState(initialContinuation.hasMore);
  const nextCursorRef = useRef<string | null>(initialContinuation.cursor);
  const loadMoreSentinelRef = useRef<HTMLButtonElement | null>(null);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(initialContinuation.hasMore);
  const seenIdsRef = useRef<Set<string>>(new Set(initialProducts.map((p) => p.id)));
  const isSearching = query.trim().length >= 2;
  hasMoreRef.current = hasMore;
  const feedCategory = useMemo(() => {
    if (!isCategoryFilterActive(categoryFilter)) return null;
    return (categoryFilter.subcategoryLabel ?? categoryFilter.parentLabel)?.trim() || null;
  }, [categoryFilter]);
  const catalog = useMemo(
    () => toCatalogQuery(filters, feedCategory),
    [filters, feedCategory],
  );
  const catalogKey = catalogQueryKey(catalog);
  const catalogRef = useRef(catalog);
  catalogRef.current = catalog;

  const search = useProductSearch({
    query,
    category: feedCategory,
    catalog,
    enabled: isSearching,
    limit: 24,
  });

  useEffect(() => {
    const urlQ = searchParams.get("q")?.trim() ?? "";
    setQuery((prev) => (urlQ !== prev ? urlQ : prev));
  }, [searchParams]);

  const feedRequestRef = useRef(0);

  useEffect(() => {
    if (catalogQueryActive(catalogRef.current)) return;
    const next = continuationFrom(initialProducts.length, initialHasMore, initialCursor);
    setProducts(initialProducts);
    setSponsored(initialSponsored);
    seenIdsRef.current = new Set(initialProducts.map((p) => p.id));
    setHasMore(next.hasMore);
    nextCursorRef.current = next.cursor;
  }, [initialProducts, initialHasMore, initialCursor, initialSponsored]);

  // Category and sheet filters are applied by the API. Skip the SSR catalog,
  // including a StrictMode effect replay that would otherwise fetch it again.
  const seenCatalogKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const firstSight = seenCatalogKeyRef.current === null;
    const requestKey = `${catalogKey}#${feedRetry}`;
    if (seenCatalogKeyRef.current === requestKey) return;
    seenCatalogKeyRef.current = requestKey;
    if (firstSight && !catalogQueryActive(catalogRef.current)) return;
    const requestId = ++feedRequestRef.current;
    let cancelled = false;
    async function reloadFiltered() {
      loadingMoreRef.current = true;
      setFeedLoading(true);
      setFeedError(null);
      setLoadingMore(true);
      setProducts([]);
      seenIdsRef.current = new Set();
      nextCursorRef.current = null;
      setHasMore(false);
      hasMoreRef.current = false;
      try {
        const site = publicSiteOrigin();
        const data = await apiProducts.getHomeFeed({
          limit: FEED_PAGE_SIZE,
          page: 1,
          catalog: catalogRef.current,
        });
        if (cancelled || requestId !== feedRequestRef.current) return;
        const cards = (data.algorithm ?? []).map((p) => homeFeedProductToCard(p, site));
        seenIdsRef.current = new Set(cards.map((c) => c.id));
        setProducts(cards);
        setSponsored((data.sponsored ?? []).map((p) => homeFeedProductToCard(p, site)));
        const browsed = catalogRef.current.category;
        if (browsed) {
          track("marketplace:search", {
            category: browsed,
            resultCount: data.total ?? cards.length,
            verifiedCount: cards.filter((c) => c.shop.verified).length,
          });
        }
        const more = Boolean(data.has_more && data.next_cursor);
        setHasMore(more);
        nextCursorRef.current = data.next_cursor ?? null;
        hasMoreRef.current = more;
      } catch {
        if (!cancelled && requestId === feedRequestRef.current) {
          setProducts([]);
          setHasMore(false);
          nextCursorRef.current = null;
          hasMoreRef.current = false;
          setFeedError("We couldn't load listings. Check your connection and try again.");
        }
      } finally {
        if (!cancelled && requestId === feedRequestRef.current) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
          setFeedLoading(false);
        }
      }
    }
    void reloadFiltered();
    return () => {
      cancelled = true;
    };
  }, [catalogKey, feedRetry]);

  const fillEmptyFeed = useCallback(async () => {
    if (catalogQueryActive(catalogRef.current)) return;
    try {
      const site = publicSiteOrigin();
      const data = await apiProducts.getHomeFeed({
        limit: FEED_PAGE_SIZE,
        page: 1,
        catalog: catalogRef.current,
      });
      const cards = (data.algorithm ?? []).map((p) => homeFeedProductToCard(p, site));
      if (cards.length === 0) return;
      seenIdsRef.current = new Set(cards.map((c) => c.id));
      setProducts(cards);
      const more = Boolean(data.has_more && data.next_cursor);
      setHasMore(more);
      nextCursorRef.current = data.next_cursor ?? null;
    } catch {
      /* keep empty SSR feed */
    }
  }, []);

  /* Boost / repost / end boost elsewhere: reload page 1 so the new ranking shows
     on return (localStorage marker survives the client router cache). */
  const reloadFeed = useCallback(async (refresh = true, neutral = false) => {
    const requestId = ++feedRequestRef.current;
    try {
      const site = publicSiteOrigin();
      const data = await apiProducts.getHomeFeed({ limit: FEED_PAGE_SIZE, page: 1, catalog: catalogRef.current, refresh, neutral });
      if (requestId !== feedRequestRef.current) return;
      const cards = (data.algorithm ?? []).map((p) => homeFeedProductToCard(p, site));
      setNewCount(0);
      if (cards.length === 0) return;
      prefetchedRef.current = null;
      seenIdsRef.current = new Set(cards.map((c) => c.id));
      loadingMoreRef.current = false;
      setLoadingMore(false);
      setProducts(cards);
      setSponsored((data.sponsored ?? []).map((p) => homeFeedProductToCard(p, site)));
      nextCursorRef.current = data.next_cursor ?? null;
      setHasMore(Boolean(data.has_more && data.next_cursor));
    } catch {
      /* keep current feed */
    }
  }, []);

  useEffect(() => {
    // Compare against the last marker this tab already reloaded for, so returning
    // to the feed (client router cache, bfcache) after an action reloads once.
    const check = () => {
      if (document.visibilityState !== "visible") return;
      const at = feedStaleAt();
      if (at && at > consumedFeedStaleAt()) {
        consumeFeedStale(at);
        void reloadFeed();
      }
    };
    const t = window.setTimeout(check, 0);
    window.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener(FEED_STALE_EVENT, check);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener(FEED_STALE_EVENT, check);
    };
  }, [reloadFeed]);

  const isBrowsingHome = !isSearching && !catalogQueryActive(catalog);
  useEffect(() => {
    if (!isBrowsingHome) return;
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      getNewListingCount()
        .then((r) => setNewCount(r.count ?? 0))
        .catch(() => {});
    };
    const id = window.setInterval(poll, 90_000);
    return () => window.clearInterval(id);
  }, [isBrowsingHome]);

  const prefetchedRef = useRef<{
    cursor: string;
    promise: ReturnType<typeof apiProducts.getHomeFeed>;
  } | null>(null);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreRef.current) return;
    const cursor = nextCursorRef.current;
    if (!cursor) {
      setHasMore(false);
      return;
    }
    const requestId = feedRequestRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const site = publicSiteOrigin();
      const cached = prefetchedRef.current;
      const pending =
        cached?.cursor === cursor
          ? cached.promise
          : apiProducts.getHomeFeed({
              limit: FEED_PAGE_SIZE,
              cursor,
              catalog: catalogRef.current,
            });
      if (cached?.cursor === cursor) prefetchedRef.current = null;
      let data;
      try {
        data = await pending;
      } catch {
        data = await apiProducts.getHomeFeed({
          limit: FEED_PAGE_SIZE,
          cursor,
          catalog: catalogRef.current,
        });
      }
      if (requestId !== feedRequestRef.current) return;
      const cards = (data.algorithm ?? []).map((p) => homeFeedProductToCard(p, site));
      const fresh = cards.filter((c) => !seenIdsRef.current.has(c.id));
      if (fresh.length === 0) {
        setHasMore(false);
        nextCursorRef.current = null;
        return;
      }
      fresh.forEach((c) => seenIdsRef.current.add(c.id));
      setProducts((prev) => [...prev, ...fresh]);
      const more = Boolean(data.has_more && data.next_cursor);
      nextCursorRef.current = data.next_cursor ?? null;
      setHasMore(more);
      if (more && data.next_cursor && prefetchedRef.current?.cursor !== data.next_cursor) {
        prefetchedRef.current = {
          cursor: data.next_cursor,
          promise: apiProducts.getHomeFeed({
            limit: FEED_PAGE_SIZE,
            cursor: data.next_cursor,
            catalog: catalogRef.current,
          }),
        };
      }
    } catch {
      if (requestId === feedRequestRef.current) setHasMore(false);
    } finally {
      if (requestId === feedRequestRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, []);

  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  useEffect(() => {
    if (!hasMore || isSearching) return;
    const node = loadMoreSentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        void loadMoreRef.current();
      },
      {
        root: null,
        rootMargin: "1200px 0px",
        threshold: 0,
      },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isSearching, products.length]);

  /* ?focus=<listingId> from "Find in feed": page through the feed until the
     listing renders, scroll to it and briefly highlight it. */
  const focusId = searchParams.get("focus");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const focusPagesRef = useRef(0);
  const focusDoneRef = useRef<string | null>(null);
  const focusResetRef = useRef<string | null>(null);
  useEffect(() => {
    if (!focusId || isSearching || focusDoneRef.current === focusId) return;
    if (focusResetRef.current !== focusId) {
      focusResetRef.current = focusId;
      void reloadFeed(true, true);
      return;
    }
    if (products.some((p) => p.id === focusId)) {
      focusDoneRef.current = focusId;
      const raf = requestAnimationFrame(() => {
        const el = document.querySelector(`[data-listing-id="${CSS.escape(focusId)}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightId(focusId);
        window.setTimeout(() => setHighlightId(null), 2600);
      });
      return () => cancelAnimationFrame(raf);
    }
    if (loadingMore) return;
    if (hasMore && focusPagesRef.current < 20) {
      focusPagesRef.current += 1;
      void loadMoreRef.current();
      return;
    }
    focusDoneRef.current = focusId;
    toast.message("We couldn't find your listing in this feed", {
      description: "Your filters may hide it, or it may be further down.",
    });
  }, [focusId, isSearching, products, hasMore, loadingMore, reloadFeed]);

  const filledEmptyRef = useRef(false);
  useEffect(() => {
    if (!session.hydrated) return;
    if (products.length > 0 || feedLoading) return;
    if (catalogQueryActive(catalogRef.current)) return;
    if (filledEmptyRef.current) return;
    filledEmptyRef.current = true;
    void fillEmptyFeed();
  }, [session.hydrated, products.length, feedLoading, fillEmptyFeed]);

  useEffect(() => {
    if (isSearching || !hasMore) return;
    const cursor = nextCursorRef.current;
    if (!cursor || prefetchedRef.current?.cursor === cursor) return;
    prefetchedRef.current = {
      cursor,
      promise: apiProducts.getHomeFeed({
        limit: FEED_PAGE_SIZE,
        cursor,
        catalog: catalogRef.current,
      }),
    };
  }, [hasMore, isSearching, products.length]);

  const commitSearch = useCallback(
    (term: string) => {
      const next = term.trim();
      setQuery(next);
      const path = next ? `/?q=${encodeURIComponent(next)}` : "/";
      // Results come from client-side SWR, so only the URL needs to change.
      // router.replace would re-render the server page and flash the
      // route skeleton; native history keeps useSearchParams in sync.
      window.history.replaceState(window.history.state, "", path);
    },
    [],
  );

  const categoryFilterActive = isCategoryFilterActive(categoryFilter);
  const categoryFilterLabel = categoryFilterDisplayLabel(categoryFilter);
  const filterHint = categoryFilterLabel ? ` · ${categoryFilterLabel}` : "";
  const anyFiltersActive =
    categoryFilterActive ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.availableNow ||
    filters.verifiedOnly ||
    filters.minRating !== null ||
    filters.location !== null ||
    filters.nearMe ||
    filters.listingKind !== null ||
    filters.opportunityKind !== null ||
    filters.compensation !== null ||
    filters.pricingModel !== null ||
    filters.badge !== null;

  const scopedGroup =
    filters.listingKind === "service" ? "Services" : filters.listingKind === "opportunity" ? "Opportunities" : null;
  const displayProducts = isSearching ? search.items : products;
  const locationAndShops = (
    <>
      <LocationPill
        filters={filters}
        onChange={setFilters}
        area={browse.area}
        signedIn={browse.signedIn}
        onAreaChange={(next) => {
          browse.setArea(next, true);
          window.scrollTo({ top: 0 });
          void reloadFeed(false);
        }}
      />
    </>
  );
  const feedEmpty = isSearching
    ? !search.loading && displayProducts.length === 0
    : !feedLoading && displayProducts.length === 0;

  return (
    <div className="relative w-full">
      <GuestGetNoticedBanner query={query} onSearch={commitSearch} />
      <HomeAgentTour />
      <div className="mb-1.5 flex flex-col gap-2 sm:mb-2 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-4">
        <div className="order-1 min-w-0 lg:flex-1">
        <ListingTypeTabs
          selected={filters.listingKind}
          allActive={filters.listingKind === null && !categoryFilterActive}
          onSelect={(listingKind) => {
            setCategoryFilter(EMPTY_CATEGORY_FILTER);
            setFilters((current) => ({
              ...current,
              listingKind,
              opportunityKind: null,
              compensation: null,
              pricingModel: null,
            }));
          }}
        />
        </div>
        <div className="order-2 min-w-0 lg:order-3 lg:basis-full">
        <CategoryBrowseSection
          selection={categoryFilter}
          onlyGroup={scopedGroup}
          onSelectionChange={(selection) => {
            setCategoryFilter(selection);
            // Inside Services/Opportunities the type tab stays; elsewhere a category replaces it.
            if (scopedGroup) return;
            setFilters((current) => ({
              ...current,
              listingKind: null,
              opportunityKind: null,
              compensation: null,
              pricingModel: null,
            }));
          }}
          showHeader={false}
          showListingShortcuts={false}
          showAllChip={false}
        />
        </div>
        <div className={`order-3 min-w-0 lg:order-2 lg:shrink-0 ${isSearching ? "lg:hidden" : ""}`}>
          <ProductFilters
            products={isSearching ? search.items : products}
            filters={filters}
            onChange={setFilters}
            contextParentLabel={categoryFilter.parentLabel}
            showLocation={false}
            extras={locationAndShops}
          />
        </div>
        {isSearching ? <div className="order-3 hidden flex-wrap items-center gap-2 lg:order-2 lg:flex">{locationAndShops}</div> : null}
      </div>

      {newCount > 0 && isBrowsingHome ? (
        <div className="pointer-events-none sticky top-20 z-sticky flex justify-center">
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              void reloadFeed(true);
            }}
            className="dm-focus pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-lg"
          >
            <ArrowUp className="size-4" aria-hidden />
            {newCount === 1 ? "1 new listing" : `${newCount} new listings`}
          </button>
        </div>
      ) : null}
      <div className={isSearching ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-6" : undefined}>
      {isSearching ? (
        <SmartFilterPanel
          products={search.items}
          filters={filters}
          onChange={setFilters}
          className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto lg:block"
        />
      ) : null}
      <div id="products-feed" className="min-w-0 space-y-2">
        {!isSearching && !anyFiltersActive ? <SponsoredRow items={sponsored} /> : null}
        <section className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                {isSearching
                  ? search.loading
                    ? `Searching “${query.trim()}”…`
                    : search.queryLocation
                      ? `Results for “${query.trim()}” in ${search.queryLocation}`
                      : `Results for “${query.trim()}”`
                  : feedLoading
                    ? "Loading listings…"
                    : filters.nearMe
                      ? "Closest to you"
                      : anyFiltersActive
                        ? `Listings${filterHint}`
                        : "Latest listings"}
              </h2>
              {!isSearching && !anyFiltersActive ? (
                <p className="text-[11px] text-muted sm:text-xs">
                  Products, services and opportunities in one place
                </p>
              ) : isSearching && !search.loading && !search.directMatch && displayProducts.length > 0 ? (
                <p className="text-[11px] text-muted sm:text-xs" role="status">
                  No exact matches. These are similar listings.
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-3 pt-1">
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => commitSearch("")}
                  className="text-[11px] font-medium text-muted transition-colors hover:text-foreground sm:text-xs"
                >
                  Clear search
                </button>
              ) : anyFiltersActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter(EMPTY_CATEGORY_FILTER);
                    setFilters(DEFAULT_FILTERS);
                  }}
                  className="text-[11px] font-medium text-muted transition-colors hover:text-foreground sm:text-xs"
                >
                  {displayProducts.length} result{displayProducts.length !== 1 ? "s" : ""} · Clear
                </button>
              ) : (
                <FeedRefreshButton
                  onRefresh={async () => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    await reloadFeed(true);
                  }}
                />
              )}
            </div>
          </div>

          {search.error ? (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700">
              {search.error}
              <button
                type="button"
                onClick={search.retry}
                className="dm-focus ml-2 font-semibold underline underline-offset-2 hover:no-underline"
              >
                Try again
              </button>
            </p>
          ) : null}
          {feedError && !isSearching ? (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700">
              {feedError}
              <button
                type="button"
                onClick={() => setFeedRetry((n) => n + 1)}
                className="dm-focus ml-2 font-semibold underline underline-offset-2 hover:no-underline"
              >
                Try again
              </button>
            </p>
          ) : null}

          {feedLoading && !isSearching && displayProducts.length === 0 ? (
            <div className={browseProductGridClass}>
              {Array.from({ length: 8 }, (_, i) => (
                <ProductCardSkeleton key={i} delay={i + 1} />
              ))}
            </div>
          ) : feedEmpty && !feedError ? (
            isSearching ? (
              <div className="space-y-4 rounded-xl border border-dashed border-border p-5">
                <p className="text-sm text-foreground">
                  {search.queryLocation
                    ? `No “${search.searchedText ?? query.trim()}” listings in ${search.queryLocation} yet.`
                    : `No listings match “${query.trim()}” yet. Try a shorter or different word.`}
                </p>
                {search.queryLocation && search.searchedText ? (
                  <button
                    type="button"
                    onClick={() => commitSearch(search.searchedText ?? "")}
                    className="dm-btn dm-btn-ghost dm-btn-sm"
                  >
                    Search all of Uganda instead
                  </button>
                ) : null}
                <FirstToPost topic={search.searchedText ?? query.trim()} kind={filters.listingKind} />
                <NeedForm initialNeed={query.trim()} area={browse.area} />
              </div>
            ) : anyFiltersActive ? (
              categoryFilterLabel || filters.listingKind ? (
                <div className="space-y-3">
                  <FirstToPost topic={categoryFilterLabel} kind={filters.listingKind} />
                  <p className="text-center text-xs text-muted">
                    Or try a different category, or{" "}
                    <button
                      type="button"
                      className="font-semibold text-foreground underline-offset-2 hover:underline"
                      onClick={() => {
                        setCategoryFilter(EMPTY_CATEGORY_FILTER);
                        setFilters(DEFAULT_FILTERS);
                      }}
                    >
                      clear filters
                    </button>
                    .
                  </p>
                </div>
              ) : (
                <EmptyState message="No listings match your filters. Change or clear your filters to see more." />
              )
            ) : (
              <DemandCapture area={browse.area} />
            )
          ) : (
            <>
              <div className={isSearching ? searchResultsGridClass : browseProductGridClass}>
                {displayProducts.map((p, idx) => (
                  <div
                    key={p.id}
                    data-listing-id={p.id}
                    className={`${productCardSlotClass(p)} rounded-xl transition-shadow duration-500 ${
                      highlightId === p.id
                        ? "ring-2 ring-[color:var(--accent)] ring-offset-2 ring-offset-background"
                        : ""
                    }`}
                  >
                    <ProductCard
                      product={p}
                      layout="vertical"
                      impressionPosition={idx + 1}
                      imagePriority={!isSearching && idx < 4}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-col items-center gap-3 pt-2">
                {!isSearching && hasMore ? (
                  <button
                    ref={loadMoreSentinelRef}
                    type="button"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/40 disabled:opacity-60"
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                ) : null}
                {isSearching && search.hasMore ? (
                  <button
                    type="button"
                    onClick={() => void search.loadMore()}
                    disabled={search.loadingMore}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/40 disabled:opacity-60"
                  >
                    {search.loadingMore ? "Loading…" : "Load more results"}
                  </button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
      </div>

    </div>
  );
}

function ListingTypeTabs({
  selected,
  allActive,
  onSelect,
}: {
  selected: ListingKind | null;
  allActive: boolean;
  onSelect: (kind: ListingKind | null) => void;
}) {
  const tabs = [
    { label: "All", kind: null, on: "bg-accent text-white shadow-sm shadow-accent/30" },
    { label: "Products", kind: "product" as const, on: "bg-listing-product text-listing-product-foreground ring-1 ring-listing-product-accent/50" },
    { label: "Services", kind: "service" as const, on: "bg-listing-service text-listing-service-foreground ring-1 ring-listing-service-accent/50" },
    { label: "Opportunities", kind: "opportunity" as const, on: "bg-listing-opportunity text-listing-opportunity-foreground ring-1 ring-listing-opportunity-accent/50" },
  ];

  return (
    <div className="flex min-w-0 items-center gap-1 overflow-x-auto py-0.5 scrollbar-none">
      <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-surface p-0.5 ring-1 ring-foreground/10" role="group" aria-label="Browse listing types">
        {tabs.map(({ label, kind, on }) => {
          const active = kind === null ? allActive : selected === kind;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(kind)}
              className={`inline-flex h-7 shrink-0 items-center rounded-full px-2 text-xs font-semibold transition-all active:scale-95 ${
                active ? on : "text-foreground/70 hover:bg-foreground/[0.05] hover:text-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <Link
        href="/shops"
        className="inline-flex h-8 shrink-0 items-center rounded-full bg-surface px-2.5 text-xs font-semibold text-foreground/70 ring-1 ring-foreground/10 transition-all hover:text-foreground hover:ring-accent/40 active:scale-95"
      >
        Shops
      </Link>
    </div>
  );
}
