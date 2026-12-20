import { useState } from "react";
import { AgentNotice } from "@/components/agent/AgentState";
import { BTN_SECONDARY, BTN_TEXT } from "@/components/dashboard/ui";

/** Soft profile-photo nudge (Phase 1 Should) on a first listing. */
export default function ProfilePhotoNudge({ href }: { href: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <AgentNotice tone="info">
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="min-w-0 flex-1 basis-56 text-xs leading-relaxed text-foreground/85">
          Add a profile photo so buyers know who they&apos;re talking to. It builds trust. You can skip this for now.
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <a href={href} className={BTN_SECONDARY}>
            Add photo
          </a>
          <button type="button" onClick={() => setDismissed(true)} className={BTN_TEXT}>
            Not now
          </button>
        </span>
      </span>
    </AgentNotice>
  );
}
