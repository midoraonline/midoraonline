import {
  AGENT_AVATAR_BACK,
  AGENT_BACKS,
  AGENT_HEADS,
  AGENT_POSES,
  type AgentExpressionId,
  type AgentPoseId,
} from "./agentPoseData";

export type { AgentExpressionId, AgentPoseId };
export { AGENT_POSE_IDS, AGENT_EXPRESSION_IDS } from "./agentPoseData";

/** Idle body motion (see `.midora-agent-m-*` in globals.css). */
export type AgentMotion = "float" | "sway" | "hop" | "bounce" | "shrug" | "alert" | "pulse" | "still";

const POSE_MOTION: Record<AgentPoseId, AgentMotion> = {
  waving: "float",
  thinking: "sway",
  "pointing-right": "float",
  "pointing-left": "float",
  "holding-box": "float",
  "checking-phone": "float",
  "thumbs-up": "hop",
  "shopping-bags": "sway",
  "headset-active": "float",
  celebrating: "bounce",
  shrugging: "shrug",
  checklist: "float",
  "security-shield": "pulse",
  "payment-waiting": "float",
  "returns-parcel": "float",
  "vendor-onboard": "float",
  "promo-tag": "sway",
  "ai-loading": "float",
  warning: "alert",
};

const POSE_EXPRESSION: Record<AgentPoseId, AgentExpressionId> = {
  waving: "excited",
  thinking: "curious",
  "pointing-right": "helpful",
  "pointing-left": "helpful",
  "holding-box": "happy",
  "checking-phone": "happy",
  "thumbs-up": "happy",
  "shopping-bags": "excited",
  "headset-active": "helpful",
  celebrating: "excited",
  shrugging: "apologetic",
  checklist: "helpful",
  "security-shield": "helpful",
  "payment-waiting": "neutral",
  "returns-parcel": "helpful",
  "vendor-onboard": "excited",
  "promo-tag": "excited",
  "ai-loading": "happy",
  warning: "neutral",
};

export function MidoraAgent({
  pose = "waving",
  expression,
  motion,
  animated = true,
  className,
  title = "",
}: {
  pose?: AgentPoseId;
  expression?: AgentExpressionId;
  motion?: AgentMotion;
  animated?: boolean;
  className?: string;
  /** Accessible name; leave empty when the surrounding text already says it (decorative). */
  title?: string;
}) {
  const p = AGENT_POSES[pose];
  const head = AGENT_HEADS[expression ?? POSE_EXPRESSION[pose]];
  const markup = `${AGENT_BACKS[p.back]}<g${p.headTransform ? ` transform="${p.headTransform}"` : ""}>${head}</g>${p.front}`;
  const m = motion ?? POSE_MOTION[pose];

  return (
    <svg
      viewBox="0 0 280 280"
      className={`${animated ? "midora-agent--animated midora-agent-enter " : ""}${className ?? ""}`}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <g className={`midora-agent-figure midora-agent-m-${m}`} dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  );
}

/** 1:1 headshot crop — used for docked launchers, chat headers and inline notices. */
export function MidoraAgentAvatar({
  expression = "happy",
  animated = true,
  className,
  title = "",
}: {
  expression?: AgentExpressionId;
  animated?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="86 38 108 108"
      className={`${animated ? "midora-agent--animated " : ""}${className ?? ""}`}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      dangerouslySetInnerHTML={{ __html: AGENT_AVATAR_BACK + AGENT_HEADS[expression] }}
    />
  );
}

/** Avatar + bouncing dots, for an assistant reply that is still loading. */
export function AgentTypingIndicator({ label = "Thinking…", face = true }: { label?: string; face?: boolean }) {
  return (
    <span className="midora-agent--animated inline-flex items-center gap-2 text-muted" role="status">
      {face ? (
        <span className="block size-5 shrink-0 overflow-hidden rounded-full">
          <MidoraAgentAvatar className="size-full" animated={false} />
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1" aria-hidden>
        {[0, 0.2, 0.4].map((d) => (
          <span
            key={d}
            className="midora-agent-dot block size-1.5 rounded-full bg-[var(--agent-secondary)]"
            style={{ animationDelay: `${d}s` }}
          />
        ))}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
