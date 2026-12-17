import Link from "next/link";
import type { ReactNode } from "react";
import { MidoraAgent, type AgentPoseId } from "./MidoraAgent";

export type ShopReminderKind = "review" | "aiDraft" | "contacts" | "photos" | "final";

const REMINDERS: Record<ShopReminderKind, { pose: AgentPoseId; title: string; body: ReactNode }> = {
  review: {
    pose: "security-shield",
    title: "Your shop may be reviewed first",
    body: "We can check the name, description and photos before a new shop goes live. You can keep setting it up while you wait, and change everything later.",
  },
  aiDraft: {
    pose: "checklist",
    title: "This is an AI draft: please check it",
    body: "Make sure the name, prices, location and contacts are true. Buyers will rely on what you publish.",
  },
  contacts: {
    pose: "checking-phone",
    title: "Use contacts you answer",
    body: "Buyers will call, WhatsApp or email you here. Only add details you check regularly.",
  },
  photos: {
    pose: "holding-box",
    title: "Use clear photos of your own",
    body: "A clear logo and banner help buyers trust your shop. Both are optional and you can add them later.",
  },
  final: {
    pose: "thumbs-up",
    title: "Almost there",
    body: (
      <>
        By opening a shop you agree to follow Midora&apos;s{" "}
        <Link href="/termsandconditions" className="font-medium text-foreground underline underline-offset-2">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/policies" className="font-medium text-foreground underline underline-offset-2">
          policies
        </Link>
        . A new shop may be reviewed before it goes live.
      </>
    ),
  },
};

/** Short reminder shown at the point in shop creation where it matters; the agent's gesture matches the topic. */
export default function ShopCreationReminder({ kind, className = "" }: { kind: ShopReminderKind; className?: string }) {
  const r = REMINDERS[kind];
  return (
    <aside
      aria-label={r.title}
      className={`flex items-center gap-3 rounded-xl border border-border bg-[var(--agent-tint)]/40 py-2 pl-2 pr-4 ${className}`}
    >
      <MidoraAgent pose={r.pose} className="size-16 shrink-0 sm:size-20" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{r.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">{r.body}</p>
      </div>
    </aside>
  );
}
