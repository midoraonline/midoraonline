import { StatusDot } from "@/components/dashboard/ui";

type Tone = "ok" | "warn" | "bad" | "neutral";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  approved: { label: "Passed the check", tone: "ok" },
  needs_review: { label: "Needs a person to check", tone: "warn" },
  rejected: { label: "Blocked by the check", tone: "bad" },
  pending: { label: "Waiting for the check", tone: "neutral" },
  processing: { label: "Being checked now", tone: "neutral" },
  failed: { label: "Check didn't finish", tone: "warn" },
};

/** The raw reasons the moderation pipeline writes, in plain words. Unknown reasons are shown as they are. */
function plainReason(reason: string | null | undefined, stage?: string | null): string | null {
  const r = (reason ?? "").trim();
  if (stage === "admin" || r.startsWith("admin_")) return "Decided by an admin";
  if (!r) return null;
  if (r.startsWith("near_duplicate")) return "Looks like a copy of another listing from this seller";
  if (r.includes("timed out")) return "The automatic check took too long";
  if (r.startsWith("auto-moderation failed")) return "The automatic check hit an error";
  if (r.startsWith("auto-approved: model unavailable")) return "Passed basic checks; the AI check was unavailable";
  if (r === "manual review required") return "Every listing needs a person right now (setting is on)";
  if (r.includes("ambiguous range")) return `Unsure result (${r.split(" in ")[0]})`;
  if (r.includes("reject threshold")) return `Clear breach (${r.split(" >=")[0]})`;
  return r;
}

/** One line for an admin row: what the automatic check decided and why. A suspension always wins. */
export default function ModerationNote({
  status,
  reason,
  stage,
  suspended = false,
  className = "mt-1",
}: {
  status?: string | null;
  reason?: string | null;
  stage?: string | null;
  suspended?: boolean;
  className?: string;
}) {
  if (suspended) {
    return (
      <p className={`flex flex-wrap items-center gap-2 text-xs text-muted ${className}`}>
        <StatusDot tone="bad">Taken down by an admin</StatusDot>
        Automatic checks won&apos;t put it back. Turn it on to restore it.
      </p>
    );
  }
  if (!status) return null;
  const s = STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  const why = plainReason(reason, stage);
  return (
    <p className={`flex flex-wrap items-center gap-2 text-xs text-muted ${className}`}>
      <span className="font-medium text-foreground/80">AI check:</span>
      <StatusDot tone={s.tone}>{s.label}</StatusDot>
      {why ? <span className="min-w-0 break-words">{why}</span> : null}
    </p>
  );
}
