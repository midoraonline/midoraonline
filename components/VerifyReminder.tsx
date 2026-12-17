"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { settingsHref } from "@/lib/settingsHref";

import { apiAuth, apiShops } from "@/lib/api";
import { useAppSession } from "@/lib/state";
import { usePublicSettings } from "@/lib/hooks/usePlatformAnalytics";
import { identityStep } from "@/lib/shop/shopStatus";

type Step = { key: string; label: string; done: boolean; href?: string };

/**
 * In-platform verification reminder, tailored by role:
 * - customer: verify email
 * - merchant: verify email, phone, then business identity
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

  const { data: shops } = useSWR(
    session.isAuthenticated && isMerchant ? "verify-reminder:my-shops" : null,
    () => apiShops.myShops().then((r) => r.items),
  );

  if (!session.isAuthenticated || !user || dismissed) return null;
  if (role === "admin" || role === "staff") return null;

  const settingsLink = settingsHref(role);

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

  const steps: Step[] = [{ key: "email", label: "Verify your email", done: !!user.email_verified }];
  if (isMerchant) {
    if (settings.flags.phone_verification_required) {
      steps.push({ key: "phone", label: "Verify your phone number", done: !!user.phone_verified, href: settingsLink });
    }
    // Same rules as the shop verification page: nothing to do once the ID is verified or in review.
    const id = shops ? identityStep(shops) : null;
    if (id) steps.push({ key: "identity", label: id.label, done: false, href: id.href });
  }
  const pending = steps.filter((s) => !s.done);
  if (pending.length === 0) return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-col gap-3 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm sm:flex-row sm:items-center"
    >
      <MidoraAgent pose="security-shield" className="hidden size-16 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">
          {isMerchant ? "Verify your details so buyers can trust your shop" : "Verify your email to keep your account safe"}
        </p>
        <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {pending.map((s) =>
            s.key === "email" ? (
              <li key={s.key} className="flex items-center gap-2">
                <span className="text-muted">Check your inbox for the link.</span>
                <button
                  type="button"
                  onClick={() => void resend()}
                  disabled={sending || cooldown}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-foreground/5 disabled:opacity-60"
                >
                  {sending ? <Loader2 className="size-3 animate-spin" aria-hidden /> : null}
                  {cooldown ? "Email sent" : "Resend email"}
                </button>
                <Link href={settingsLink} className="text-xs font-medium text-accent underline-offset-2 hover:underline">
                  Use a code instead
                </Link>
              </li>
            ) : (
              <li key={s.key}>
                <Link href={s.href ?? settingsLink} className="font-medium text-accent underline-offset-2 hover:underline">
                  {s.label}
                </Link>
              </li>
            ),
          )}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Close"
        className="self-end rounded-lg p-1.5 text-muted hover:bg-foreground/5 hover:text-foreground sm:self-center"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
