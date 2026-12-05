"use client";

import { ArrowDown, ArrowUp, Sparkles } from "lucide-react";

import ProductCard, { productCardSlotClass } from "@/components/productcard";
import type { ProductCardData } from "@/components/productcard";
import type { FeedPreviewResponse, FeedPreviewSide } from "@/lib/api/admin";

export type PreviewScores = FeedPreviewSide["scores"];

export type PreviewCard = { card: ProductCardData; position: number };

const MODE_LABEL: Record<string, string> = {
  exploration: "Discovery slot",
  boosted: "Boosted",
  sponsored: "Sponsored",
};

const TYPE_LABEL: Record<string, string> = { product: "Product", service: "Service", opportunity: "Opportunity", job: "Opportunity" };

function Change({ move }: { move?: { before: number | null; after: number } }) {
  if (!move) return null;
  if (move.before === null) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-accent/10 px-1 font-semibold text-accent">
        <Sparkles className="size-3" aria-hidden /> New
      </span>
    );
  }
  const diff = move.before - move.after;
  if (diff === 0) return <span className="text-muted">Same place</span>;
  const up = diff > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded px-1 font-semibold ${up ? "bg-success-subtle text-success" : "bg-error-subtle text-error"}`}>
      {up ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
      {Math.abs(diff)}
      <span className="sr-only">{up ? "places up" : "places down"} (was #{move.before})</span>
    </span>
  );
}

/** The Home card grid, each card topped with its position, how it moved and why it is there. */
export default function PreviewGrid({
  items,
  scores,
  changes,
  compact = false,
}: {
  items: PreviewCard[];
  scores: PreviewScores;
  changes?: FeedPreviewResponse["changes"];
  compact?: boolean;
}) {
  const grid = compact
    ? "grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 [&>*]:min-w-0"
    : "grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-5 [&>*]:min-w-0";
  return (
    <ul className={grid}>
      {items.map(({ card, position }) => {
        const info = scores[card.id];
        const mode = card.placement && card.placement !== "organic" ? card.placement : info?.mode;
        const parts = info ? Object.entries(info.parts).map(([k, v]) => `${k} ${v}`).join(" · ") : "";
        return (
          <li key={card.id} className={productCardSlotClass(card)}>
            <div
              className="mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] tabular-nums text-foreground-muted"
              title={info?.score !== null && info?.score !== undefined ? `Score ${info.score}${parts ? ` (${parts})` : ""}` : undefined}
            >
              <span className="font-semibold text-foreground">#{position}</span>
              <Change move={changes?.[card.id]} />
              <span>{TYPE_LABEL[card.item_type ?? "product"] ?? "Product"}</span>
              {mode && MODE_LABEL[mode] ? <span className="rounded bg-warning-subtle px-1 text-warning">{MODE_LABEL[mode]}</span> : null}
              {info?.score !== null && info?.score !== undefined ? <span className="ml-auto">Score {Math.round(info.score)}</span> : null}
            </div>
            <ProductCard product={card} layout="vertical" trackImpressions={false} />
          </li>
        );
      })}
    </ul>
  );
}
