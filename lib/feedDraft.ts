// Draft feed settings shared between the Feed tuning tab and the Feed preview tab (same browser only).
const KEY = "midora:admin:feed-draft";
const SAME_TAB_EVENT = "midora:feed-draft";

export type FeedDraft = { overrides: Record<string, number>; at: number };

export function readFeedDraft(): FeedDraft | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as FeedDraft) : null;
    return parsed && typeof parsed.overrides === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function writeFeedDraft(overrides: Record<string, number> | null) {
  try {
    if (overrides) window.localStorage.setItem(KEY, JSON.stringify({ overrides, at: Date.now() }));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked (private mode): the preview still works from its own page.
  }
  window.dispatchEvent(new Event(SAME_TAB_EVENT));
}

/** Calls `onChange` when the draft changes in this tab or another one. */
export function subscribeFeedDraft(onChange: (draft: FeedDraft | null) => void): () => void {
  const handle = (e: Event) => {
    if (e instanceof StorageEvent && e.key !== KEY) return;
    onChange(readFeedDraft());
  };
  window.addEventListener("storage", handle);
  window.addEventListener(SAME_TAB_EVENT, handle);
  return () => {
    window.removeEventListener("storage", handle);
    window.removeEventListener(SAME_TAB_EVENT, handle);
  };
}
