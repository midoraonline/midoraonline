"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";

/** Lets a buyer ask for a fresh Home order now: newer listings and a new set of sponsored ones. */
export default function FeedRefreshButton({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);

  async function run() {
    if (busy) return;
    setBusy(true);
    try {
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={busy}
      aria-label="Refresh listings"
      className="dm-focus inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-surface-muted disabled:opacity-70"
    >
      <RefreshCw className={`size-3.5 ${busy ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
      {busy ? "Refreshing…" : "Refresh"}
    </button>
  );
}
