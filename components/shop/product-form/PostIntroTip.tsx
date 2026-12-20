"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { readFlag, writeFlag } from "@/components/agent/agentFlags";

const FLAG = "post-intro-v1";
const noSubscribe = () => () => {};

const TIPS = [
  { n: 1, title: "Add clear photos", body: "Your own photos, in good light. The first one is what buyers see." },
  { n: 2, title: "Say what it is and the price", body: "A short title, a few lines about it, your area and the price in UGX." },
  { n: 3, title: "Check with AI, then post", body: "AI reads your listing and tells you what to fix before buyers see it." },
];

/** One-time walkthrough at the top of a seller's first listing form. */
export default function PostIntroTip() {
  // Server render counts as "seen" so the tip only appears after hydration, never mismatching.
  const seen = useSyncExternalStore(noSubscribe, () => readFlag(FLAG), () => true);
  const [closed, setClosed] = useState(false);
  if (seen || closed) return null;

  function close() {
    writeFlag(FLAG);
    setClosed(true);
  }

  return (
    <aside
      aria-labelledby="post-intro-title"
      className="relative rounded-xl border border-border bg-[var(--agent-tint)]/40 p-4 sm:p-5"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close tips"
        className="dm-focus absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted hover:bg-foreground/5 hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
      <div className="flex items-center gap-3 pr-8">
        <MidoraAgent pose="checklist" className="-my-2 size-20 shrink-0" />
        <div>
          <p id="post-intro-title" className="text-sm font-semibold text-foreground">
            Let&apos;s post your listing
          </p>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">Three steps. You can change anything later.</p>
        </div>
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {TIPS.map((t) => (
          <li key={t.n} className="flex gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-white tabular-nums">
              {t.n}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{t.title}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={close} className="dm-btn dm-btn-primary dm-btn-sm">
          Got it
        </button>
      </div>
    </aside>
  );
}
