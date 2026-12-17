"use client";

import { MidoraAgent } from "@/components/agent/MidoraAgent";
import { AgentState } from "@/components/agent/AgentState";
import ShopCreationReminder from "@/components/agent/ShopCreationReminder";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { leaveFlow, useUrlStep } from "@/lib/hooks/useUrlStep";
import { PenLine, Sparkles } from "lucide-react";

import StandaloneShell from "@/components/StandaloneShell";
import CreateShopConcierge from "@/components/createShopConcierge";
import OpenShopWizard from "@/components/openShopWizard";
import VerifyChannelStep from "@/components/post/VerifyChannelStep";
import StepFrame from "@/components/post/StepFrame";
import { BTN_GHOST, BTN_PRIMARY, BTN_PRIMARY_LG, BTN_SECONDARY, BTN_SECONDARY_LG, BTN_TEXT } from "@/components/dashboard/ui";
import { useAppSession } from "@/lib/state";
import type { apiShops } from "@/lib/api";
import { fetchVerificationStatus, type VerificationStatus } from "@/lib/verification";

type CreationMode = "choose" | "quick" | "manual";

export default function OpenShopPage() {
  return (
    <Suspense fallback={null}>
      <OpenShopFlow />
    </Suspense>
  );
}

const STEP_FOR: Record<CreationMode, string> = { choose: "choose", quick: "ai", manual: "manual" };

function OpenShopFlow() {
  const router = useRouter();
  const session = useAppSession();
  // ?step=choose|ai|manual so the browser back button returns to the choice.
  const flow = useUrlStep("step");
  const mode: CreationMode = flow.value === "ai" ? "quick" : flow.value === "manual" ? "manual" : "choose";
  function setMode(next: CreationMode) {
    if (next === mode) return;
    if (next === "choose") flow.back("choose");
    else flow.go(STEP_FOR[next], next === "manual" ? { extra: { part: "1" } } : undefined);
  }
  const [createdShop, setCreatedShop] = useState<apiShops.Shop | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const stillResolving =
    !session.hydrated || (session.isAuthenticated && session.user === undefined);

  useEffect(() => {
    if (stillResolving) return;
    if (!session.isAuthenticated) {
      router.replace("/login?next=/open-shop");
    }
  }, [stillResolving, session.isAuthenticated, router]);

  useEffect(() => {
    if (!session.hydrated || !session.isAuthenticated) return;
    let active = true;
    fetchVerificationStatus()
      .then((status) => {
        if (!active) return;
        setVerificationError(null);
        setVerificationStatus(status);
      })
      .catch(() => {
        if (active) setVerificationError("We couldn't check your account. Check your connection and try again.");
      });
    return () => {
      active = false;
    };
  }, [session.hydrated, session.isAuthenticated, attempt]);

  if (stillResolving) {
    return (
      <StandaloneShell eyebrow="Open a shop">
        <div className="grid min-h-[calc(100dvh-64px)] place-items-center p-6">
          <div className="flex flex-col items-center gap-1 text-muted" role="status">
            <MidoraAgent pose="waving" className="size-32" />
            <p className="text-sm font-medium">Loading…</p>
          </div>
        </div>
      </StandaloneShell>
    );
  }

  if (!session.isAuthenticated) return null;

  if (!verificationStatus) {
    return (
      <StandaloneShell eyebrow="Open a shop">
        <div className="grid min-h-[calc(100dvh-64px)] place-items-center p-6">
          <div className="flex flex-col items-center gap-3 text-center text-muted">
            {verificationError ? (
              <AgentState
                kind="error"
                message={verificationError}
                action={
                  <button type="button" onClick={() => setAttempt((n) => n + 1)} className={BTN_SECONDARY}>
                    Try again
                  </button>
                }
              />
            ) : (
              <div role="status" className="flex flex-col items-center gap-1">
                <MidoraAgent pose="security-shield" className="size-32" />
                <p className="text-sm font-medium">Checking your account…</p>
              </div>
            )}
          </div>
        </div>
      </StandaloneShell>
    );
  }

  if (!verificationStatus.can_post) {
    return (
      <StandaloneShell eyebrow="Open a shop">
        <VerifyChannelStep
          status={verificationStatus}
          onVerified={setVerificationStatus}
          onBack={() => leaveFlow(router)}
        />
      </StandaloneShell>
    );
  }

  const verifiedContacts = {
    email: verificationStatus.email_verified ? verificationStatus.email : null,
    phone: verificationStatus.phone_verified ? verificationStatus.phone : null,
  };

  return (
    <StandaloneShell eyebrow="Open a shop">
      {createdShop ? (
        <CreatedSuccess shop={createdShop} onCreateAnother={() => { setCreatedShop(null); flow.go("choose", { replace: true, extra: { part: null } }); }} />
      ) : (
        <>
          {mode === "choose" ? <ChooseStart onPick={setMode} onBack={() => leaveFlow(router)} /> : null}
          <div className={mode === "quick" ? "" : "hidden"}>
            <div className="min-h-[calc(100dvh-4rem)] bg-surface-page">
            <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
              <button type="button" onClick={() => setMode("choose")} className={`${BTN_GHOST} -ml-2 mb-4`}>
                Back
              </button>
              <CreateShopConcierge
                onShopCreated={setCreatedShop}
                verifiedContacts={verifiedContacts}
                enabled={mode === "quick"}
              />
              <button type="button" onClick={() => setMode("manual")} className={`${BTN_SECONDARY_LG} mt-6 w-full`}>
                <PenLine className="size-4" aria-hidden />
                Fill in the form myself instead
              </button>
            </div>
            </div>
          </div>
          <div className={mode === "manual" ? "" : "hidden"}>
            <OpenShopWizard
              onPreferAi={() => setMode("quick")}
              onExit={() => setMode("choose")}
              verifiedContacts={verifiedContacts}
            />
          </div>
        </>
      )}
    </StandaloneShell>
  );
}

function ChooseStart({ onPick, onBack }: { onPick: (m: CreationMode) => void; onBack: () => void }) {
  const options = [
    {
      mode: "quick" as const,
      icon: Sparkles,
      title: "Use AI",
      text: "Tell us about your business in a sentence or two. We draft your shop, and you check it before it goes live.",
      badge: "Fastest",
      cta: "Start with AI",
    },
    {
      mode: "manual" as const,
      icon: PenLine,
      title: "Fill in a form",
      text: "Add your shop details yourself, one short step at a time.",
      badge: null,
      cta: "Use the form",
    },
  ];
  return (
    <StepFrame
      title="How do you want to set up your shop?"
      subtitle="You can change everything later."
      onBack={onBack}
      wide
      plain
    >
      <ShopCreationReminder kind="review" className="mb-4" />
      <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4">
        {options.map((o) => {
          const primary = o.mode === "quick";
          return (
            <div
              key={o.mode}
              className={`relative flex flex-col rounded-xl border-2 p-5 shadow-xs sm:p-6 ${
                primary ? "border-accent bg-accent/[0.04]" : "border-border bg-surface"
              }`}
            >
              <span className="grid size-11 place-items-center rounded-xl bg-accent/10 text-accent" aria-hidden>
                <o.icon className="size-6" />
              </span>
              {o.badge ? (
                <span className="absolute right-4 top-4 rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-white">
                  {o.badge}
                </span>
              ) : null}
              <h2 className="mt-4 text-base font-semibold text-foreground">{o.title}</h2>
              <p className="mt-1 flex-1 text-sm text-muted">{o.text}</p>
              <button
                type="button"
                onClick={() => onPick(o.mode)}
                className={`mt-5 w-full ${primary ? BTN_PRIMARY_LG : BTN_SECONDARY_LG}`}
              >
                <o.icon className="size-4" aria-hidden />
                {o.cta}
              </button>
            </div>
          );
        })}
      </div>
    </StepFrame>
  );
}

function CreatedSuccess({ shop, onCreateAnother }: { shop: apiShops.Shop; onCreateAnother: () => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <MidoraAgent
        pose={shop.is_active === false ? "checklist" : "celebrating"}
        className="mb-2 size-36 sm:size-44"
      />
      <p className="text-sm text-muted">
        {shop.is_active === false ? "We're reviewing your shop" : "Your shop is live!"}
      </p>
      <h1 className="mt-1 text-xl font-semibold text-foreground">{shop.name}</h1>
      <p className="mt-1 text-sm text-muted">
        {shop.is_active === false
          ? "We need to check the name, description or photos. We'll let you know when it's live. You can keep setting it up while you wait."
          : "Post your first listing, or finish your shop details when you're ready."}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={`/merchant/shops/${shop.id}`} className={BTN_PRIMARY}>
          Manage shop
        </Link>
        <Link href={`/shops/${encodeURIComponent(shop.slug)}`} className={BTN_SECONDARY}>
          View shop page
        </Link>
      </div>
      <button type="button" onClick={onCreateAnother} className={`${BTN_TEXT} mt-6`}>
        Open another shop
      </button>
    </div>
  );
}
