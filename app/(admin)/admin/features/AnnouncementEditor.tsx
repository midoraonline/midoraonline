"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import { Loader2 } from "lucide-react";
import SettingsSwitch from "@/components/settings/SettingsSwitch";
import { AnnouncementMessage } from "@/components/AnnouncementBar";
import { ApiError, apiErrorMessage } from "@/lib/api/base";
import {
  ANNOUNCEMENT_LABEL_MAX,
  ANNOUNCEMENT_MESSAGE_MAX,
  getAnnouncementSetting,
  updateAnnouncement,
} from "@/lib/api/platformSettings";
import { BTN_GHOST, BTN_PRIMARY, CARD, CARD_HEADER, INPUT } from "@/components/dashboard/ui";

type Draft = { enabled: boolean; message: string; linkUrl: string; linkLabel: string };

/** Matches the server default, so a never-saved strip shows what people see today. */
const DEFAULT_DRAFT: Draft = {
  enabled: true,
  message: "Open a shop or post a listing",
  linkUrl: "/open-shop",
  linkLabel: "Open your shop",
};

const clean = (v: string) => v.replace(/\s+/g, " ").trim();

function linkProblem(url: string): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return url.startsWith("//") ? "Start a Midora page with a single /, like /shops." : null;
  try {
    if (new URL(url).protocol === "https:") return null;
  } catch {
    /* fall through */
  }
  return "Use / for a Midora page (like /shops), or a full https:// link.";
}

function problemOf(d: Draft): string | null {
  const message = clean(d.message);
  const url = clean(d.linkUrl);
  if (d.enabled && !message) return "Write a message before turning the announcement on.";
  if (message.length > ANNOUNCEMENT_MESSAGE_MAX) return `Keep the message to ${ANNOUNCEMENT_MESSAGE_MAX} characters or fewer.`;
  const bad = linkProblem(url);
  if (bad) return bad;
  if (url && !clean(d.linkLabel)) return "Add the link text people will tap.";
  return null;
}

const same = (a: Draft, b: Draft) =>
  a.enabled === b.enabled &&
  clean(a.message) === clean(b.message) &&
  clean(a.linkUrl) === clean(b.linkUrl) &&
  clean(a.linkLabel) === clean(b.linkLabel);

export default function AnnouncementEditor() {
  const ids = useId();
  const [saved, setSaved] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft>(DEFAULT_DRAFT);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    getAnnouncementSetting()
      .then((row) => {
        if (!alive) return;
        const next: Draft =
          row && row.updatedAt
            ? { enabled: row.enabled, message: row.message, linkUrl: row.linkUrl ?? "", linkLabel: row.linkLabel ?? "" }
            : DEFAULT_DRAFT;
        setSaved(next);
        setDraft(next);
      })
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  const problem = useMemo(() => problemOf(draft), [draft]);
  const dirty = saved ? !same(draft, saved) : false;
  const preview = clean(draft.message)
    ? {
        message: clean(draft.message),
        linkUrl: clean(draft.linkUrl) && clean(draft.linkLabel) ? clean(draft.linkUrl) : null,
        linkLabel: clean(draft.linkUrl) && clean(draft.linkLabel) ? clean(draft.linkLabel) : null,
      }
    : null;

  async function save() {
    if (problem || saving) return;
    setSaving(true);
    try {
      const url = clean(draft.linkUrl);
      const row = await updateAnnouncement({
        enabled: draft.enabled,
        message: clean(draft.message),
        linkUrl: url || null,
        linkLabel: url ? clean(draft.linkLabel) : null,
      });
      const next: Draft = {
        enabled: row.enabled,
        message: row.message,
        linkUrl: row.linkUrl ?? "",
        linkLabel: row.linkLabel ?? "",
      };
      setSaved(next);
      setDraft(next);
      void mutate("settings-public");
      toast.success(next.enabled ? "Announcement saved. People will see it within a minute." : "Announcement turned off.");
    } catch (err) {
      if (err instanceof ApiError && err.code === "unknown_setting") {
        toast.error("The server doesn't have announcements yet. Deploy the latest API, then try again.");
      } else {
        toast.error(apiErrorMessage(err, "We couldn't save the announcement. Try again."));
      }
    } finally {
      setSaving(false);
    }
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const messageLength = clean(draft.message).length;

  return (
    <section id="announcement" className={`${CARD} mb-6 scroll-mt-24`}>
      <div className={CARD_HEADER}>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">Announcement</h2>
          <p className="text-xs text-muted">The message in the strip at the top of every page and dashboard.</p>
        </div>
      </div>

      {loadError ? (
        <p className="px-4 py-4 text-sm text-muted sm:px-5">
          We couldn&apos;t load the announcement. Refresh the page to try again.
        </p>
      ) : !saved ? (
        <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted sm:px-5">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Loading announcement
        </div>
      ) : (
        <form
          className="space-y-4 px-4 py-4 sm:px-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <SettingsSwitch
            label="Show announcement"
            hint={draft.enabled ? "On: everyone sees the strip below." : "Off: the strip shows contact details only."}
            checked={draft.enabled}
            disabled={saving}
            onChange={(enabled) => set({ enabled })}
          />

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label htmlFor={`${ids}-message`} className="text-sm font-medium text-foreground">
                Message
              </label>
              <span
                className={`text-xs tabular-nums ${messageLength > ANNOUNCEMENT_MESSAGE_MAX ? "text-error" : "text-muted"}`}
                aria-live="polite"
              >
                {messageLength}/{ANNOUNCEMENT_MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id={`${ids}-message`}
              rows={2}
              value={draft.message}
              onChange={(e) => set({ message: e.target.value })}
              placeholder="e.g. Boosts are half price this week"
              className={`${INPUT} h-auto resize-none py-2`}
            />
            <p className="mt-1 text-xs text-muted">Keep it short. On phones, long messages get cut off.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${ids}-url`} className="mb-1.5 block text-sm font-medium text-foreground">
                Link <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id={`${ids}-url`}
                value={draft.linkUrl}
                onChange={(e) => set({ linkUrl: e.target.value })}
                placeholder="e.g. /open-shop"
                inputMode="url"
                autoComplete="off"
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor={`${ids}-label`} className="mb-1.5 block text-sm font-medium text-foreground">
                Link text <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id={`${ids}-label`}
                value={draft.linkLabel}
                maxLength={ANNOUNCEMENT_LABEL_MAX}
                onChange={(e) => set({ linkLabel: e.target.value })}
                placeholder="e.g. Open your shop"
                autoComplete="off"
                className={INPUT}
              />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-foreground">Preview</p>
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="flex h-9 items-center justify-center bg-primary px-4 text-xs text-primary-foreground/85">
                {draft.enabled && preview ? (
                  <AnnouncementMessage announcement={preview} />
                ) : (
                  <span className="text-primary-foreground/60">
                    {draft.enabled ? "Write a message to see it here" : "Announcement is off"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {problem && dirty ? <p className="text-sm text-error" role="alert">{problem}</p> : null}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {dirty ? (
              <button type="button" className={BTN_GHOST} disabled={saving} onClick={() => setDraft(saved)}>
                Undo changes
              </button>
            ) : null}
            <button type="submit" className={BTN_PRIMARY} disabled={!dirty || Boolean(problem) || saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {saving ? "Saving" : "Save announcement"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
