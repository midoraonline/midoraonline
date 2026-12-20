"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { settingsHref } from "@/lib/settingsHref";

import { apiAuth, apiShops } from "@/lib/api";
import { useAppSession } from "@/lib/state";
import { usePublicSettings } from "@/lib/hooks/usePlatformAnalytics";
import { identityStep } from "@/lib/shop/shopStatus";
import { buildVerifySteps, type VerifyStep } from "@/lib/shop/verifySteps";

const DISMISS_KEY = "midora:verify-reminder:dismissed";
const LINK_BTN =
  "dm-focus inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-foreground/5 disabled:opacity-60";

/**
 * In-platform verification reminder, tailored by role:
 * - customer: verify email
 * - merchant: verify email, phone, then ID (each step says what to have ready and links to where it's done)
 * - admin/staff: nothing
 */
export default function VerifyReminder() {
  const session = useAppSession();
  const user = session.user;
  const role = user?.user_role ?? "customer";
  const isMerchant = role === "merchant";
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const settings = usePublicSettings();

  // Closing hides it for this visit only; it comes back next time until the steps are done.
  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      /* storage blocked: show it */
    }
  }, []);

  const { data: shops } = useSWR(
    session.isAuthenticated && isMerchant ? "verify-reminder:my-shops" : null,
    () => apiShops.myShops().then((r) => r.items),
  );

  if (!session.isAuthenticated || !user || dismissed) return null;
  if (role === "admin" || role === "staff") return null;

  const settingsLink = settingsHref(role);
  const steps = buildVerifySteps({
    email: user.email,
    emailVerified: !!user.email_verified,
    phoneRequired: isMerchant && !!settings.flags.phone_verification_required,
    phoneVerified: !!user.phone_verified,
    // Same rules as the shop verification page: nothing to do once the ID is verified or in review.
    identity: isMerchant && shops ? identityStep(shops) : null,
    hasShop: !!shops?.length,
    settingsLink,
  });
  if (steps.length === 0) return null;

  function close() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage blocked: closes until reload */
    }
  }

  async function resend() {
    if (sending || cooldown) return;
    setSending(true);
    try {
      const res = await apiAuth.resendVerificationEmail();
      toast.success(
        res.already_verified ? "Your email is already verified." : "Verification email sent. Check your inbox and spam folder.",
      );
      setCooldown(true);
      window.setTimeout(() => setCooldown(false), 60_000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(
        /429|too many/i.test(msg)
          ? "Wait a minute, then ask for another email."
          : "We couldn't send the email right now. Try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  const actions = (s: VerifyStep) =>
    s.key === "email" ? (
      <>
        <button type="button" onClick={() => void resend()} disabled={sending || cooldown} className={LINK_BTN}>
          {sending ? <Loader2 className="size-3 animate-spin" aria-hidden /> : null}
          {cooldown ? "Email sent" : "Resend email"}
        </button>
        <Link href={`${settingsLink}#settings-email`} className="text-xs font-medium text-accent underline-offset-2 hover:underline">
          Use a code instead
        </Link>
      </>
    ) : s.cta ? (
      <Link href={s.cta.href} className={LINK_BTN}>
        {s.cta.label}
      </Link>
    ) : null;

  return (
    <section
      aria-labelledby="verify-reminder-title"
      className="relative mb-4 flex gap-3 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm"
    >
      <MidoraAgent pose="security-shield" className="hidden size-20 shrink-0 self-center sm:block" />
      <div className="min-w-0 flex-1 pr-8">
        <p id="verify-reminder-title" className="font-medium text-foreground">
          {isMerchant ? "Verify your details so buyers can trust your shop" : "Verify your email to keep your account safe"}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {steps.length === 1 ? "1 step left. It takes a few minutes." : `${steps.length} steps left. Each takes a few minutes.`}
        </p>
        <ol className="mt-3 space-y-2">
          {steps.map((s, i) => (
            <li
              key={s.key}
              className="flex flex-col gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 gap-2.5">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold tabular-nums text-accent">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{s.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.need}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 pl-8 sm:pl-0">{actions(s)}</div>
            </li>
          ))}
        </ol>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="dm-focus absolute right-2 top-2 rounded-lg p-1.5 text-muted hover:bg-foreground/5 hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
    </section>
  );
}
