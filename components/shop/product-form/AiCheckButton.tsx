import { Sparkles } from "lucide-react";
import { aiCheckHint, type AiReviewState } from "./useAiReview";

/** Grey until the listing has enough to check, then orange to invite the seller to run it. */
export default function AiCheckButton({
  ai,
  showHint = true,
  compact = false,
  className = "",
}: {
  ai: AiReviewState;
  showHint?: boolean;
  /** Short label for the phone action bar. */
  compact?: boolean;
  className?: string;
}) {
  const { ready, missing, aiChecking, aiCheck } = ai;
  const label = aiChecking ? "Checking…" : aiCheck ? "Check again" : compact ? "AI check" : "Check with AI";
  return (
    <div className={`space-y-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => void ai.runQualityCheck()}
        // Not `disabled` when unready: a tap explains what's missing (there's no hover tooltip on phones).
        disabled={aiChecking}
        aria-disabled={!ready || aiChecking}
        title={ready ? undefined : aiCheckHint(missing)}
        className={`dm-focus inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors sm:h-9 ${
          ready ? "border-accent bg-accent/10 text-accent hover:bg-accent/15" : "border-border bg-surface text-muted"
        } disabled:opacity-60`}
      >
        <Sparkles className="size-4" aria-hidden />
        {label}
      </button>
      {showHint ? <p className="text-xs text-muted">{aiCheckHint(missing)}</p> : null}
    </div>
  );
}
