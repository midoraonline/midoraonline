import type { IdentityStep } from "./shopStatus";

export type VerifyStepKey = "email" | "phone" | "identity";

export type VerifyStep = {
  key: VerifyStepKey;
  title: string;
  /** What the person needs and what happens next, in one or two short sentences. */
  need: string;
  /** Button label and where it goes. Email uses an inline "Resend" instead. */
  cta?: { label: string; href: string };
};

/** ID copy for each status, so the banner says what to have ready, not just "verify". */
function identityCopy(id: IdentityStep, hasShop: boolean): Pick<VerifyStep, "title" | "need"> {
  if (!hasShop) {
    return { title: "Verify your ID", need: "Open a shop first. Then add your national ID and a selfie to get the ID verified badge." };
  }
  switch (id.status) {
    case "submitted":
      return { title: "Send your ID for review", need: "Your ID is saved but not sent. Send it and we'll check it in about 1 working day." };
    case "rejected":
      return { title: "Fix your ID details", need: "We asked for a change. Open the page to see what to fix, then send it again." };
    default:
      return {
        title: "Verify your ID",
        need: "Have your national ID, passport or driving permit, and take a selfie holding it. We check it in about 1 working day.",
      };
  }
}

export function buildVerifySteps({
  email,
  emailVerified,
  phoneRequired,
  phoneVerified,
  identity,
  hasShop,
  settingsLink,
}: {
  email?: string | null;
  emailVerified: boolean;
  phoneRequired: boolean;
  phoneVerified: boolean;
  identity: IdentityStep | null;
  hasShop: boolean;
  settingsLink: string;
}): VerifyStep[] {
  const steps: VerifyStep[] = [];
  if (!emailVerified) {
    steps.push({
      key: "email",
      title: "Verify your email",
      need: email ? `Open the link we sent to ${email}. Check spam too.` : "Open the link we sent to your email. Check spam too.",
    });
  }
  if (phoneRequired && !phoneVerified) {
    steps.push({
      key: "phone",
      title: "Verify your phone number",
      need: "We send a code by SMS. Type it in to confirm the number buyers will call.",
      cta: { label: "Verify phone", href: `${settingsLink}#settings-phone` },
    });
  }
  if (identity) {
    steps.push({ key: "identity", ...identityCopy(identity, hasShop), cta: { label: identity.label, href: identity.href } });
  }
  return steps;
}
