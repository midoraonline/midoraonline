"use client";

import { useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { aiCheckHint, type AiReviewState } from "./useAiReview";

const DOES = [
  "Checks the title matches your photos",
  "Tells you if the description is clear enough",
  "Suggests a better title, description or category. You choose what to use.",
];

/** The agent explains the AI check and what's still missing; opens above its trigger. */
export default function AiCheckInfo({
  ai,
  align,
  onClose,
  onRun,
}: {
  ai: AiReviewState;
  align: "left" | "right";
  onClose: () => void;
  onRun: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      const root = ref.current?.parentElement;
      if (root && !root.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby="ai-check-info-title"
      tabIndex={-1}
      className={`absolute bottom-full z-modal mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-4 text-left shadow-xl outline-none ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="dm-focus absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted hover:bg-foreground/5 hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
      <div className="flex items-center gap-2 pr-6">
        <MidoraAgent pose={ai.ready ? "pointing-right" : "checklist"} className="-my-2 -ml-1 size-16 shrink-0" />
        <p id="ai-check-info-title" className="text-sm font-semibold text-foreground">
          I&apos;ll read your listing before buyers do
        </p>
      </div>
      <ul className="mt-3 space-y-1.5">
        {DOES.map((d) => (
          <li key={d} className="flex gap-2 text-xs leading-relaxed text-foreground/85">
            <Check className="mt-0.5 size-3.5 shrink-0 text-[color:var(--success)]" aria-hidden />
            {d}
          </li>
        ))}
      </ul>
      <p
        className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
          ai.ready ? "bg-success-subtle text-foreground" : "bg-warning-subtle text-foreground"
        }`}
        role="status"
      >
        {aiCheckHint(ai.missing)}
      </p>
      {ai.ready ? (
        <button type="button" onClick={onRun} className="dm-btn dm-btn-primary dm-btn-sm mt-3 w-full">
          {ai.aiCheck ? "Check again" : "Check now"}
        </button>
      ) : (
        <p className="mt-2 text-[11px] text-muted">It takes a few seconds and never changes your listing on its own.</p>
      )}
    </div>
  );
}
