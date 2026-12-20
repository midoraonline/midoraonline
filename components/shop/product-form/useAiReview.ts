import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { platformActionMessage } from "@/lib/platformMessages";
import { checkListingQuality, type ListingQualityRequest, type ListingQualityResponse } from "@/lib/api/aiListing";
import type { FormDraft, SetDraft } from "./types";

export type SuggestionKey = "title" | "description" | "category";

const MIN_TITLE = 10;
const MIN_DESCRIPTION = 40;

/** What's still missing before the AI check is worth running (empty = ready). */
export function aiCheckMissing(draft: FormDraft): string[] {
  const missing: string[] = [];
  if (draft.title.trim().length < MIN_TITLE) missing.push("a clear title");
  if (draft.description.trim().length < MIN_DESCRIPTION) missing.push("a few lines about it");
  if (!draft.category.trim()) missing.push("a category");
  return missing;
}

/** "Add a clear title and a category to check with AI." */
export function aiCheckHint(missing: string[]): string {
  if (!missing.length) return "Ready. AI will tell you what to improve.";
  const list =
    missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`;
  return `Add ${list} to check with AI.`;
}

/** AI quality verdict for the draft, plus accept/dismiss of its suggested replacements. */
export function useAiReview(draft: FormDraft, setDraft: SetDraft, buildRequest: () => ListingQualityRequest) {
  const [aiCheck, setAiCheck] = useState<ListingQualityResponse | null>(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [dismissed, setDismissed] = useState<Partial<Record<SuggestionKey, boolean>>>({});
  /** The seller ran the check at least once; after they edit, posting doesn't run it again (server moderation still checks). */
  const [hasChecked, setHasChecked] = useState(false);
  /** Suggestions used since the last check; the other suggestions stay until used or dismissed. */
  const [applied, setApplied] = useState<SuggestionKey[]>([]);

  // A manual edit drops the stale verdict; applying one suggestion sets this
  // ref first so it doesn't wipe the other suggestions still pending review.
  const applyingSuggestionRef = useRef(false);
  const metaKey = JSON.stringify(draft.meta);
  useEffect(() => {
    if (applyingSuggestionRef.current) {
      applyingSuggestionRef.current = false;
      return;
    }
    setAiCheck(null);
    setDismissed({});
    setApplied([]);
  }, [
    draft.title,
    draft.description,
    draft.category,
    draft.image_urls.length,
    draft.price_ugx,
    draft.location_name,
    metaKey,
  ]);

  async function runQualityCheck() {
    if (aiChecking) return;
    const missing = aiCheckMissing(draft);
    if (missing.length) {
      toast.error(aiCheckHint(missing));
      return;
    }
    setAiChecking(true);
    try {
      const result = await checkListingQuality(buildRequest());
      setAiCheck(result);
      setHasChecked(true);
      setDismissed({});
      setApplied([]);
      // The results sit at the end of the form; bring them into view wherever the button was.
      requestAnimationFrame(() =>
        document.getElementById("ai-review-results")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      if (result.ok) {
        toast.success("Your listing looks good", { description: result.feedback });
      } else {
        toast.warning("The AI check found things to improve", { description: result.feedback });
      }
    } catch (err) {
      toast.error("We couldn't run the AI check", {
        description: platformActionMessage(err, "Try again in a moment."),
      });
    } finally {
      setAiChecking(false);
    }
  }

  const dismiss = (key: SuggestionKey) => setDismissed((s) => ({ ...s, [key]: true }));

  function apply(key: SuggestionKey, patch: Partial<FormDraft>) {
    // Only skip the "manual edit" reset when this actually changes the draft, or the next real edit would be missed.
    const changes = (Object.keys(patch) as (keyof FormDraft)[]).some((k) => patch[k] !== draft[k]);
    if (changes) {
      applyingSuggestionRef.current = true;
      setDraft((d) => ({ ...d, ...patch }));
    }
    dismiss(key);
    setApplied((a) => (a.includes(key) ? a : [...a, key]));
  }

  function applySuggestion(key: SuggestionKey) {
    if (!aiCheck) return;
    if (key === "title" && aiCheck.suggested_title) apply(key, { title: aiCheck.suggested_title });
    if (key === "description" && aiCheck.suggested_description) {
      apply(key, { description: aiCheck.suggested_description });
    }
    if (key === "category" && aiCheck.suggested_category) {
      apply(key, { category: aiCheck.suggested_subcategory || aiCheck.suggested_category });
    }
  }

  const missing = aiCheckMissing(draft);
  return {
    missing,
    ready: missing.length === 0,
    aiCheck,
    setAiCheck,
    aiChecking,
    setAiChecking,
    hasChecked,
    setHasChecked,
    applied,
    /** The verdict predates suggestions the seller used, so it no longer blocks posting. */
    stale: applied.length > 0,
    dismissed,
    dismiss,
    runQualityCheck,
    applySuggestion,
  };
}

export type AiReviewState = ReturnType<typeof useAiReview>;
