import { MidoraAgent, type AgentPoseId } from "./MidoraAgent";

/** Which gesture fits which kind of loading screen. */
export const LOADER_POSES = {
  list: "ai-loading",
  feed: "shopping-bags",
  shops: "pointing-right",
  cards: "promo-tag",
  inbox: "checking-phone",
  settings: "checklist",
  shop: "holding-box",
  auth: "security-shield",
  product: "thinking",
} as const satisfies Record<string, AgentPoseId>;

export type LoaderKind = keyof typeof LOADER_POSES;

/**
 * The agent working while content loads. Purely visual: the surrounding skeleton
 * region owns the accessible "Loading…" status, so everything here is aria-hidden.
 * Server-safe, so it works in `loading.tsx` files.
 */
export default function AgentLoader({
  kind = "list",
  label,
  size = "md",
  className = "",
}: {
  kind?: LoaderKind;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dim = { sm: "size-14", md: "size-20", lg: "size-28 sm:size-32" }[size];
  return (
    <div aria-hidden="true" className={`flex items-center gap-2 ${className}`}>
      <MidoraAgent pose={LOADER_POSES[kind]} className={`${dim} shrink-0`} />
      {label ? <span className="text-sm font-medium text-muted">{label}</span> : null}
    </div>
  );
}
