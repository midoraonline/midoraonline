"use client";

import Link from "next/link";
import { ArrowRight, Mail, MapPin, Megaphone } from "lucide-react";
import { usePublicSettings } from "@/lib/hooks/usePlatformAnalytics";
import type { Announcement } from "@/lib/api/platformSettings";

const CONTACT_EMAIL = "midoraonline@gmail.com";

/** The message and its optional link. Shared by the live strip and the admin preview. */
export function AnnouncementMessage({ announcement }: { announcement: Announcement }) {
  const { message, linkUrl, linkLabel } = announcement;
  const external = Boolean(linkUrl && !linkUrl.startsWith("/"));
  const linkClass =
    "group inline-flex shrink-0 items-center gap-1 font-semibold text-accent underline-offset-2 transition-colors hover:underline dm-focus";
  return (
    <span className="flex min-w-0 items-center justify-center gap-2">
      <Megaphone className="hidden size-3.5 shrink-0 text-accent sm:block" aria-hidden />
      <span className="min-w-0 truncate">{message}</span>
      {linkUrl && linkLabel ? (
        external ? (
          <a href={linkUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {linkLabel}
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>
        ) : (
          <Link href={linkUrl} className={linkClass}>
            {linkLabel}
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )
      ) : null}
    </span>
  );
}

/**
 * Strip at the very top of the app. The message is set by admins in
 * Admin › Features › Announcement; it's hidden when they turn it off.
 * `compact` drops the contact details and hides the bar entirely with no message (dashboards).
 */
export default function AnnouncementBar({ compact = false }: { compact?: boolean }) {
  const { announcement } = usePublicSettings();

  if (compact) {
    if (!announcement) return null;
    return (
      <div role="region" aria-label="Announcement" className="border-b border-primary/20 bg-primary text-primary-foreground">
        <div className="flex h-9 items-center justify-center px-4 text-xs text-primary-foreground/85">
          <AnnouncementMessage announcement={announcement} />
        </div>
      </div>
    );
  }

  return (
    <div role="region" aria-label="Announcement" className="border-b border-primary/20 bg-primary text-primary-foreground">
      <div className="dm-container flex h-9 items-center justify-center gap-4 sm:justify-between">
        <div className="hidden shrink-0 items-center gap-4 text-xs text-primary-foreground/75 sm:flex">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary-foreground"
          >
            <Mail className="size-3.5 text-accent" aria-hidden />
            {CONTACT_EMAIL}
          </a>
          <span className="hidden items-center gap-1.5 md:inline-flex">
            <MapPin className="size-3.5 text-accent" aria-hidden />
            Kampala, Uganda
          </span>
        </div>
        {/* Fades in once settings load so the strip never flashes an old message. */}
        <div
          className={`min-w-0 text-xs text-primary-foreground/85 transition-opacity duration-300 ${
            announcement ? "opacity-100" : "opacity-0"
          }`}
        >
          {announcement ? <AnnouncementMessage announcement={announcement} /> : null}
        </div>
      </div>
    </div>
  );
}
