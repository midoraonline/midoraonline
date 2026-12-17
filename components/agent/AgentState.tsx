import type { ReactNode } from "react";
import { MidoraAgent, MidoraAgentAvatar, type AgentExpressionId, type AgentMotion, type AgentPoseId } from "./MidoraAgent";

export type AgentStateKind =
  | "empty"
  | "noResults"
  | "error"
  | "warning"
  | "success"
  | "notFound"
  | "celebrate"
  | "verify"
  | "payment"
  | "returns"
  | "shipped"
  | "onboard"
  | "promo"
  | "loading"
  | "welcome"
  | "help";

type Tone = "neutral" | "error" | "warning" | "success";

/** One place that decides which gesture + face + mood each situation gets. */
const KINDS: Record<AgentStateKind, { pose: AgentPoseId; expression?: AgentExpressionId; motion?: AgentMotion; tone: Tone }> = {
  empty: { pose: "shrugging", expression: "curious", tone: "neutral" },
  noResults: { pose: "thinking", expression: "curious", tone: "neutral" },
  error: { pose: "headset-active", expression: "apologetic", motion: "shrug", tone: "error" },
  warning: { pose: "warning", expression: "neutral", tone: "warning" },
  success: { pose: "thumbs-up", expression: "happy", tone: "success" },
  notFound: { pose: "pointing-left", expression: "curious", tone: "neutral" },
  celebrate: { pose: "celebrating", expression: "excited", tone: "success" },
  verify: { pose: "security-shield", expression: "helpful", tone: "neutral" },
  payment: { pose: "payment-waiting", expression: "neutral", tone: "neutral" },
  returns: { pose: "returns-parcel", expression: "helpful", tone: "neutral" },
  shipped: { pose: "holding-box", expression: "happy", tone: "neutral" },
  onboard: { pose: "vendor-onboard", expression: "excited", tone: "neutral" },
  promo: { pose: "promo-tag", expression: "excited", tone: "neutral" },
  loading: { pose: "ai-loading", expression: "happy", tone: "neutral" },
  welcome: { pose: "waving", expression: "excited", tone: "neutral" },
  help: { pose: "headset-active", expression: "helpful", tone: "neutral" },
};

const BLOB: Record<Tone, string> = {
  neutral: "bg-[var(--agent-tint)]",
  error: "bg-error-subtle",
  warning: "bg-warning-subtle",
  success: "bg-success-subtle",
};

const SIZE = {
  sm: "size-24",
  md: "size-36",
  lg: "size-44 sm:size-52",
} as const;

/**
 * Full-figure state block for empty lists, errors, 404s and success moments.
 * Server-safe; colours follow the nearest `--agent-*` theme (a shop's, or Midora's default).
 */
export function AgentState({
  kind,
  pose,
  expression,
  title,
  message,
  action,
  as: Heading = "h3",
  size = "md",
  layout = "stack",
  className = "",
}: {
  kind: AgentStateKind;
  /** Override the preset gesture / face. */
  pose?: AgentPoseId;
  expression?: AgentExpressionId;
  title?: ReactNode;
  message?: ReactNode;
  action?: ReactNode;
  /** Heading level for `title`; use h1 when this is the page's main message. */
  as?: "h1" | "h2" | "h3";
  size?: keyof typeof SIZE;
  layout?: "stack" | "row";
  className?: string;
}) {
  const preset = KINDS[kind];
  const row = layout === "row";
  const alert = preset.tone === "error" || preset.tone === "warning";

  return (
    <div
      role={alert ? "alert" : undefined}
      className={`flex items-center ${row ? "gap-4 text-left" : "flex-col text-center"} ${className}`}
    >
      <div className={`relative shrink-0 ${row ? "size-24 sm:size-28" : SIZE[size]}`}>
        <span className={`absolute inset-[10%] rounded-full ${BLOB[preset.tone]}`} aria-hidden />
        <MidoraAgent
          pose={pose ?? preset.pose}
          expression={expression ?? preset.expression}
          motion={pose ? undefined : preset.motion}
          className="relative size-full"
        />
      </div>
      <div className={`min-w-0 ${row ? "" : "mt-1"}`}>
        {title ? <Heading className="text-base font-semibold tracking-tight text-foreground">{title}</Heading> : null}
        {message ? (
          <p className={`${title ? "mt-1" : ""} max-w-sm text-sm leading-relaxed text-muted ${row ? "" : "mx-auto"}`}>{message}</p>
        ) : null}
        {action ? <div className={`mt-4 flex flex-wrap gap-2 ${row ? "" : "justify-center"}`}>{action}</div> : null}
      </div>
    </div>
  );
}

const NOTICE: Record<"error" | "warning" | "success" | "info", { expression: AgentExpressionId; box: string; ring: string }> = {
  error: { expression: "apologetic", box: "border-error/20 bg-error-subtle text-error", ring: "ring-error/40" },
  warning: { expression: "neutral", box: "border-warning/25 bg-warning-subtle text-foreground", ring: "ring-warning/50" },
  success: { expression: "happy", box: "border-success/20 bg-success-subtle text-foreground", ring: "ring-success/40" },
  info: { expression: "helpful", box: "border-border bg-surface-muted text-foreground", ring: "ring-[var(--agent-secondary)]/40" },
};

/** Inline banner with the agent's face reacting to the message — for form, chat and page errors. */
export function AgentNotice({
  tone = "info",
  children,
  action,
  className = "",
}: {
  tone?: keyof typeof NOTICE;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const t = NOTICE[tone];
  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${t.box} ${className}`}
    >
      <span className={`block size-9 shrink-0 overflow-hidden rounded-full ring-2 ${t.ring}`}>
        <MidoraAgentAvatar expression={t.expression} className="size-full" />
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      {action ? <span className="shrink-0">{action}</span> : null}
    </div>
  );
}
