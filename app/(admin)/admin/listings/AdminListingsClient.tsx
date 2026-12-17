"use client";

import AdminBoostButton from "@/components/admin/AdminBoostButton";
import AdminBoostStatus from "@/components/admin/AdminBoostStatus";
import ModerationNote from "@/components/admin/ModerationNote";
import SearchField, { useDebounced } from "@/components/dashboard/SearchField";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiAdmin } from "@/lib/api";
import { platformActionMessage } from "@/lib/platformMessages";
import type { AdminListingProduct } from "@/lib/api/admin";
import {
  BTN_SECONDARY,
  BTN_TEXT,
  EmptyState,
  FilterBar,
  LIST,
  PageHeader,
  Pagination,
  StatusDot,
  UnderlineTabs,
  formatCount as fmt,
  relativeTime,
  useTabParam,
} from "@/components/dashboard/ui";

const FILTERS = ["pending_review", "active", "rejected", "all"] as const;
const FILTER_LABELS: Record<string, string> = {
  pending_review: "In review",
  active: "Active",
  rejected: "Rejected",
  all: "All",
};
type ListingFilter = "pending_review" | "active" | "rejected" | "all";

type Props = {
  initialItems: AdminListingProduct[];
  initialTotalPages: number;
};

export default function AdminListingsClient({ initialItems, initialTotalPages }: Props) {
  const [listings, setListings] = useState<AdminListingProduct[]>(initialItems);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [filter, setFilter] = useTabParam(FILTERS, "pending_review");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [rejectConfirm, setRejectConfirm] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());

  const PER_PAGE = 20;

  const load = useCallback(async () => {
    try {
      const qs: { limit?: number; status?: string; page?: number; search?: string } = { limit: PER_PAGE, page };
      if (filter !== "all") qs.status = filter;
      if (q) qs.search = q;
      const res = await apiAdmin.listAdminListings(qs);
      setListings(res.items);
      setTotalPages(res.total_pages);
    } catch {
      setListings([]);
    }
  }, [filter, page, q]);

  useEffect(() => { void load(); }, [load]);

  const handleReview = async (id: string, action: "approve" | "reject") => {
    setReviewing(id);
    try {
      await apiAdmin.reviewListing(id, action, notesMap[id] || undefined);
      setNotesMap((prev) => { const n = { ...prev }; delete n[id]; return n; });
      setRejectConfirm(null);
      toast.success(action === "approve" ? "Listing approved. It's live now." : "Listing rejected.");
      load();
    } catch (err) {
      toast.error(
        platformActionMessage(
          err,
          action === "approve" ? "We couldn't approve this listing. Try again." : "We couldn't reject this listing. Try again.",
        ),
      );
    }
    setReviewing(null);
  };

  const statusTone = (st: string) =>
    st === "active" ? "ok" : st === "pending_review" ? "warn" : st === "rejected" ? "bad" : "neutral";

  return (
    <div>
      <PageHeader title="Listings" description="Approve or reject listings from every shop." />
      <UnderlineTabs
        tabs={FILTERS.map((f) => ({ value: f, label: FILTER_LABELS[f] }))}
        value={filter}
        onChange={(f) => {
          setFilter(f as ListingFilter);
          setPage(1);
        }}
      />
      <FilterBar>
        <SearchField
          id="listing-search"
          label="Search listings"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Title, shop, category or listing ID"
          className="sm:w-96"
        />
      </FilterBar>

      {listings.length === 0 ? (
        <EmptyState
          message={
            q
              ? `No ${filter === "all" ? "" : `${FILTER_LABELS[filter].toLowerCase()} `}listings match “${q}”. Try a shorter word or check the All tab.`
              : filter === "pending_review"
                ? "No listings waiting for review."
                : "No listings here yet."
          }
        />
      ) : (
        <>
          <ul className={LIST}>
            {listings.map((listing) => {
              const canApprove = listing.status !== "active";
              const canReject = listing.status !== "rejected";
              return (
                <li key={listing.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-1 gap-3">
                    {listing.image_urls?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.image_urls[0]} alt="" className="size-12 shrink-0 rounded-md object-cover ring-1 ring-border" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold">{listing.title}</p>
                        <StatusDot tone={statusTone(listing.status)}>
                          <span className="capitalize">{listing.status.replace(/_/g, " ")}</span>
                        </StatusDot>
                      </div>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-muted">
                        UGX {fmt(listing.price_ugx)} · {listing.shop_name ?? listing.shop_id}
                        {listing.category ? ` · ${listing.category}` : ""} · {fmt(listing.view_count)} view{listing.view_count === 1 ? "" : "s"}
                        {listing.reports_count ? ` · ${fmt(listing.reports_count)} report${listing.reports_count === 1 ? "" : "s"}` : ""} ·{" "}
                        <span title={new Date(listing.created_at).toLocaleString()}>{relativeTime(listing.created_at)}</span>
                      </p>
                      <ModerationNote status={listing.moderation?.status} reason={listing.moderation?.reason} stage={listing.moderation?.stage} />
                      <AdminBoostStatus listingId={listing.id} className="mt-1" />
                      {listing.review_notes ? (
                        <p className="mt-1 text-xs text-muted">Review note: {listing.review_notes}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:w-56">
                    <div className="flex flex-wrap gap-2">
                      {listing.status === "active" ? (
                        <AdminBoostButton target="listing" id={listing.id} name={listing.title} />
                      ) : null}
                      {canApprove ? (
                        <button
                          type="button"
                          onClick={() => handleReview(listing.id, "approve")}
                          disabled={reviewing === listing.id}
                          className={BTN_SECONDARY}
                        >
                          {listing.status === "rejected" ? "Approve again" : "Approve listing"}
                        </button>
                      ) : null}
                      {canReject ? (
                        rejectConfirm === listing.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleReview(listing.id, "reject")}
                              disabled={reviewing === listing.id}
                              className="inline-flex h-9 items-center rounded-lg bg-rose-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
                            >
                              Yes, reject listing
                            </button>
                            <button type="button" onClick={() => setRejectConfirm(null)} className={BTN_TEXT}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRejectConfirm(listing.id)}
                            className="text-sm font-medium text-rose-600 hover:underline"
                          >
                            Reject listing
                          </button>
                        )
                      ) : null}
                    </div>
                    <input
                      type="text"
                      placeholder="Review note (optional)"
                      aria-label="Review note"
                      value={notesMap[listing.id] ?? ""}
                      onChange={(e) => setNotesMap((prev) => ({ ...prev, [listing.id]: e.target.value }))}
                      className="h-10 w-full rounded-lg border border-border bg-surface shadow-xs px-3 text-sm placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
