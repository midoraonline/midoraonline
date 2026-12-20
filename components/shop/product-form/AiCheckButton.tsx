"use client";

import { useCallback, useState } from "react";
import { Info } from "lucide-react";
import { AgentTypingIndicator, MidoraAgentAvatar } from "@/components/agent/MidoraAgent";
import AiCheckInfo from "./AiCheckInfo";
import { aiCheckHint, type AiReviewState } from "./useAiReview";

/** The agent's AI check: grey until the listing has enough to check, then orange. The ⓘ explains what it does. */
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
  const [infoOpen, setInfoOpen] = useState(false);
  const closeInfo = useCallback(() => setInfoOpen(false), []);
  const label = aiCheck ? "Check again" : compact ? "AI check" : "Check with AI";

  function run() {
    setInfoOpen(false);
    void ai.runQualityCheck();
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="relative flex items-stretch gap-1.5">
        <button
          type="button"
          // Not ready: the agent explains what's missing instead of an error (there's no hover tooltip on phones).
          onClick={() => (ready ? run() : setInfoOpen(true))}
          disabled={aiChecking}
          aria-disabled={!ready || aiChecking}
          title={ready ? undefined : aiCheckHint(missing)}
          className={`dm-focus inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border pl-1.5 pr-4 text-sm font-semibold transition-colors sm:h-9 ${
            ready ? "border-accent bg-accent/10 text-accent hover:bg-accent/15" : "border-border bg-surface text-muted"
          } disabled:opacity-80`}
        >
          {aiChecking ? (
            <AgentTypingIndicator label="Checking your listing" />
          ) : (
            <span className="block size-7 shrink-0 overflow-hidden rounded-full ring-1 ring-border sm:size-6">
              <MidoraAgentAvatar expression={aiCheck?.critical && !ai.stale ? "apologetic" : ready ? "excited" : "helpful"} className="size-full" />
            </span>
          )}
          <span className="truncate">{aiChecking ? "Checking…" : label}</span>
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen((o) => !o)}
          aria-label="What does the AI check do?"
          aria-expanded={infoOpen}
          className="dm-focus grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground sm:h-9 sm:w-9"
        >
          <Info className="size-4" aria-hidden />
        </button>
        {infoOpen ? <AiCheckInfo ai={ai} align={compact ? "left" : "right"} onClose={closeInfo} onRun={run} /> : null}
      </div>
      {showHint ? <p className="text-xs text-muted">{aiCheckHint(missing)}</p> : null}
    </div>
  );
}
