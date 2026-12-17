"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { MidoraAgent, MidoraAgentAvatar } from "./MidoraAgent";

/** Dispatch on `window` to open any mounted agent launcher (e.g. from a "Chat now" button). */
export const OPEN_AGENT_CHAT_EVENT = "midora:open-agent-chat";

type Phase = "pending" | "welcome" | "docking" | "docked";
type Flight = { x: number; y: number; scale: number };

const WELCOME_DELAY_MS = 700;
const AUTO_DOCK_MS = 5200;
const RESUME_DOCK_MS = 2200;
const FLIGHT_S = 0.85;

export default function AgentChatLauncher({
  launcherLabel,
  title,
  subtitle = "AI assistant · Online",
  greeting,
  welcomeKey = null,
  positionClassName,
  children,
}: {
  launcherLabel: string;
  title: string;
  subtitle?: string;
  greeting?: { title: string; body: string };
  /** sessionStorage key; when set, the agent greets once per session before docking. */
  welcomeKey?: string | null;
  positionClassName: string;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>(welcomeKey && greeting ? "pending" : "docked");
  const [flight, setFlight] = useState<Flight | null>(null);
  const [landed, setLanded] = useState(false);
  const openAfterDock = useRef(false);
  const orbRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const dock = useCallback((thenOpen = false) => {
    clearTimer();
    openAfterDock.current = openAfterDock.current || thenOpen;
    const orb = orbRef.current?.getBoundingClientRect();
    const seat = dockRef.current?.getBoundingClientRect();
    if (!orb || !seat || orb.width === 0) {
      setPhase("docked");
      if (openAfterDock.current) setOpen(true);
      openAfterDock.current = false;
      return;
    }
    setFlight({
      x: seat.left + seat.width / 2 - (orb.left + orb.width / 2),
      y: seat.top + seat.height / 2 - (orb.top + orb.height / 2),
      scale: seat.width / orb.width,
    });
    setPhase("docking");
  }, []);

  useEffect(() => {
    if (phase !== "pending" || !welcomeKey) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(welcomeKey) === "1";
    } catch {
      // Storage blocked (private mode) — still greet, just not deduped.
    }
    const skip = seen || !!reduceMotion;
    const t = setTimeout(() => {
      if (!skip) {
        try {
          sessionStorage.setItem(welcomeKey, "1");
        } catch {}
      }
      setPhase(skip ? "docked" : "welcome");
    }, skip ? 0 : WELCOME_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase, welcomeKey, reduceMotion]);

  useEffect(() => {
    if (phase !== "welcome") return;
    timer.current = setTimeout(() => dock(), AUTO_DOCK_MS);
    return clearTimer;
  }, [phase, dock]);

  useEffect(() => {
    const onOpen = () => {
      if (phase === "welcome") dock(true);
      else if (phase === "docking") openAfterDock.current = true;
      else setOpen(true);
    };
    window.addEventListener(OPEN_AGENT_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_AGENT_CHAT_EVENT, onOpen);
  }, [phase, dock]);

  useEffect(() => {
    if (!landed) return;
    const t = setTimeout(() => setLanded(false), 1900);
    return () => clearTimeout(t);
  }, [landed]);

  const onFlightDone = () => {
    if (phase !== "docking") return;
    setPhase("docked");
    setFlight(null);
    setLanded(true);
    if (openAfterDock.current) setOpen(true);
    openAfterDock.current = false;
  };

  const toggle = () => {
    if (phase === "welcome") return dock(true);
    if (phase === "docking") {
      openAfterDock.current = true;
      return;
    }
    setOpen((v) => !v);
  };

  const showWelcome = (phase === "welcome" || phase === "docking") && !!greeting;
  const docking = phase === "docking";

  return (
    <div className={`z-fab fixed right-6 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3 ${positionClassName}`}>
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="w-[min(100%,320px)] origin-bottom-right overflow-hidden rounded-2xl border border-border bg-surface shadow-xl sm:w-[360px] sm:rounded-3xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-surface/95 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="relative shrink-0">
                  <span className="block size-9 overflow-hidden rounded-full ring-2 ring-[var(--agent-secondary)]/30">
                    <MidoraAgentAvatar className="size-full" />
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-tight">{title}</p>
                  <p className="truncate text-[11px] text-muted">{subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-primary/5 hover:text-foreground dm-focus"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="p-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {showWelcome && greeting ? (
        <div
          className="flex items-end gap-2"
          onPointerEnter={() => phase === "welcome" && clearTimer()}
          onPointerLeave={() => {
            if (phase !== "welcome") return;
            clearTimer();
            timer.current = setTimeout(() => dock(), RESUME_DOCK_MS);
          }}
        >
          <motion.div
            role="status"
            initial={{ opacity: 0, x: 18, scale: 0.92 }}
            animate={docking ? { opacity: 0, x: 10, scale: 0.94 } : { opacity: 1, x: 0, scale: 1 }}
            transition={docking ? { duration: 0.2 } : { type: "spring", stiffness: 320, damping: 24, delay: 0.35 }}
            className="relative mb-6 w-[min(220px,calc(100vw-9.5rem))] origin-bottom-right rounded-2xl rounded-br-md border border-border bg-surface p-3 shadow-xl"
          >
            <button
              type="button"
              onClick={() => dock()}
              aria-label="Dismiss greeting"
              className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full text-muted transition-colors hover:bg-primary/5 hover:text-foreground dm-focus"
            >
              <X className="size-3" />
            </button>
            <p className="pr-5 text-sm font-semibold tracking-tight">{greeting.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{greeting.body}</p>
            <button
              type="button"
              onClick={() => dock(true)}
              className="mt-2.5 inline-flex items-center rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 dm-focus"
            >
              Chat now
            </button>
          </motion.div>

          {/* The orb pops in waving, then flies along an arc into the launcher seat. */}
          <motion.div
            ref={orbRef}
            aria-hidden
            initial={{ opacity: 0, scale: 0.3, y: 40 }}
            animate={
              docking && flight
                ? { opacity: 1, x: flight.x, y: flight.y, scale: flight.scale, rotate: [0, -14, 0] }
                : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }
            }
            transition={
              docking
                ? {
                    x: { duration: FLIGHT_S, ease: [0.25, 0.9, 0.35, 1] },
                    y: { duration: FLIGHT_S, ease: [0.55, 0, 0.85, 0.45] },
                    scale: { duration: FLIGHT_S, ease: [0.4, 0, 0.2, 1] },
                    rotate: { duration: FLIGHT_S, ease: "easeInOut" },
                  }
                : { type: "spring", stiffness: 260, damping: 18 }
            }
            onAnimationComplete={onFlightDone}
            className="relative size-24 shrink-0 sm:size-28"
          >
            <div className="absolute inset-0 overflow-hidden rounded-full midora-agent-orb shadow-xl ring-4 ring-surface">
              <motion.div
                className="absolute inset-0"
                animate={{ opacity: docking ? 0 : 1 }}
                transition={{ duration: FLIGHT_S * 0.6 }}
              >
                <MidoraAgent pose="waving" className="size-full translate-y-[6%] scale-[1.18]" />
              </motion.div>
              <motion.div
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: docking ? 1 : 0 }}
                transition={{ duration: FLIGHT_S * 0.6, delay: FLIGHT_S * 0.25 }}
              >
                <MidoraAgentAvatar className="size-full" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      ) : null}

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full bg-primary py-1.5 pl-1.5 pr-4 text-xs font-semibold text-primary-foreground shadow-md hover:opacity-95 dm-focus"
      >
        <span ref={dockRef} className="relative grid size-8 shrink-0 place-items-center">
          {phase === "docked" ? (
            <motion.span
              key="seated"
              initial={landed ? { scale: 1.35 } : false}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 14 }}
              className="block size-8 overflow-hidden rounded-full ring-2 ring-primary-foreground/70"
            >
              <MidoraAgentAvatar className="size-full" />
            </motion.span>
          ) : (
            <span className="block size-8 rounded-full border-2 border-dashed border-primary-foreground/35" />
          )}
          {landed ? (
            <span className="midora-agent-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--agent-secondary)]" aria-hidden />
          ) : null}
          {phase === "docked" ? (
            <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-primary" aria-hidden />
          ) : null}
        </span>
        <span className="truncate">{launcherLabel}</span>
      </motion.button>
    </div>
  );
}
