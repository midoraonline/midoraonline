"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { MidoraAgent, type AgentPoseId } from "./MidoraAgent";
import { readFlag, writeFlag } from "./agentFlags";

export type TourStep = {
  /** Matches `data-tour="…"` on the element to point at; the first visible one wins. */
  target: string;
  title: string;
  body: string;
  pose?: AgentPoseId;
};

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;
const CARD_W = 320;
const GAP = 12;

function findTarget(name: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
  }
  return null;
}

function rectOf(el: HTMLElement): Rect {
  const r = el.getBoundingClientRect();
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
}

/**
 * First-visit walkthrough: the agent points at a few controls, one at a time.
 * Steps whose target isn't on screen (signed out, other breakpoint) are skipped.
 */
export default function AgentTour({ id, steps, delayMs = 900 }: { id: string; steps: TourStep[]; delayMs?: number }) {
  const flag = `tour:${id}`;
  const [active, setActive] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (readFlag(flag)) return;
    const t = window.setTimeout(() => {
      const visible = steps.filter((s) => findTarget(s.target));
      if (visible.length > 0) setActive(visible);
    }, delayMs);
    return () => window.clearTimeout(t);
  }, [flag, steps, delayMs]);

  const finish = useCallback(() => {
    writeFlag(flag);
    setActive(null);
  }, [flag]);

  const step = active?.[index];

  useLayoutEffect(() => {
    if (!step) return;
    const el = findTarget(step.target);
    if (!el) return;
    el.scrollIntoView({ block: "nearest", behavior: "auto" });
    const update = () => setRect(rectOf(el));
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);

  useEffect(() => {
    if (!step) return;
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, finish]);

  if (!active || !step || !rect) return null;

  const last = index === active.length - 1;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(CARD_W, vw - 32);
  const below = rect.top + rect.height / 2 < vh / 2;
  const left = Math.max(16, Math.min(rect.left + rect.width / 2 - width / 2, vw - width - 16));
  const pos = below ? { top: rect.top + rect.height + GAP } : { bottom: vh - rect.top + GAP };

  return (
    <div className="fixed inset-0 z-modal" role="presentation">
      {/* Click-catcher; the spotlight's huge shadow does the dimming. */}
      <div className="absolute inset-0" onClick={finish} aria-hidden />
      <div
        aria-hidden
        className="pointer-events-none absolute rounded-xl outline-2 outline-offset-0 outline-accent transition-all duration-200 motion-reduce:transition-none"
        style={{ ...rect, boxShadow: "0 0 0 9999px rgb(15 23 42 / 0.55)" }}
      />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-tour-title"
        aria-describedby="agent-tour-body"
        tabIndex={-1}
        className="absolute rounded-2xl border border-border bg-surface p-4 shadow-xl outline-none"
        style={{ ...pos, left, width }}
      >
        <button
          type="button"
          onClick={finish}
          aria-label="Close the tour"
          className="dm-focus absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted hover:bg-foreground/5 hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
        <div className="flex items-start gap-3 pr-6">
          <MidoraAgent key={step.target} pose={step.pose ?? "pointing-right"} className="-ml-1 -mt-2 size-20 shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-medium tabular-nums text-muted">
              {index + 1} of {active.length}
            </p>
            <p id="agent-tour-title" className="mt-0.5 text-sm font-semibold text-foreground">
              {step.title}
            </p>
            <p id="agent-tour-body" className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
              {step.body}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2">
          {index > 0 ? (
            <button type="button" onClick={() => setIndex(index - 1)} className="dm-btn dm-btn-ghost dm-btn-sm">
              Back
            </button>
          ) : (
            <button type="button" onClick={finish} className="dm-btn dm-btn-ghost dm-btn-sm">
              Skip
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? finish() : setIndex(index + 1))}
            className="dm-btn dm-btn-primary dm-btn-sm min-w-20"
          >
            {last ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
