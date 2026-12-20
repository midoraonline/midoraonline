import { MidoraAgent } from "@/components/agent/MidoraAgent";
import type { Product } from "@/lib/api/products";

/** Moderation status when editing a rejected or pending listing. */
export default function ModerationBanner({ product }: { product: Product }) {
  const rejected = product.status === "rejected";
  const pending = product.status === "pending_review";
  if (!rejected && !pending) return null;
  const notes = product.review_notes ?? "";
  const tone = rejected
    ? "border-[color:var(--error)]/40 bg-[color:var(--error)]/10 text-[color:var(--error)]"
    : "border-amber-400/40 bg-amber-400/10 text-amber-700 dark:text-amber-300";
  const heading = rejected ? "Not approved" : "In review";
  const body =
    notes || "Most checks finish within a minute. Your listing goes live as soon as it's approved.";
  const hint = rejected
    ? "Fix what's mentioned above, then save. We'll check it again."
    : notes
      ? "Edit the title, description or photos, then save. We'll check it again."
      : null;
  return (
    <div role="status" className={`flex items-center gap-3 rounded-xl border py-2 pl-2 pr-4 text-sm ${tone}`}>
      <MidoraAgent
        pose={rejected ? "warning" : "ai-loading"}
        expression={rejected ? "apologetic" : "helpful"}
        className="size-16 shrink-0 sm:size-20"
      />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{heading}</p>
        <p className="text-xs leading-relaxed opacity-95">{body}</p>
        {hint ? <p className="text-xs font-medium opacity-80">{hint}</p> : null}
      </div>
    </div>
  );
}
