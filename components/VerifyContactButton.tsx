"use client";

import { useState } from "react";
import { MaterialSymbol } from "@/components/MaterialSymbol";
import OtpCodeField from "@/components/OtpCodeField";

type Props = {
  /** Current value of the phone/WhatsApp field being verified. */
  value: string;
  verified: boolean;
  disabled?: boolean;
  /** Shown in error copy, e.g. "phone number" or "WhatsApp number". */
  label?: string;
  /** Resolve to "verified" when no code is needed (the number is already proved). */
  sendCode: () => Promise<unknown>;
  /** Should persist the verified number/flag on success (throws on failure). */
  confirmCode: (code: string) => Promise<unknown>;
  onSuccess?: () => void;
};

/** Inline "Verify" button → OTP code entry, reused for phone (SMS) and WhatsApp checks. */
export default function VerifyContactButton({
  value,
  verified,
  disabled,
  label = "number",
  sendCode,
  confirmCode,
  onSuccess,
}: Props) {
  const [stage, setStage] = useState<"idle" | "sending" | "code" | "confirming">("idle");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    if (!value.trim()) {
      setError(`Enter a ${label} first.`);
      return;
    }
    setError(null);
    setStage("sending");
    try {
      if ((await sendCode()) === "verified") {
        setStage("idle");
        onSuccess?.();
        return;
      }
      setStage("code");
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err && typeof (err as Error).message === "string"
          ? (err as Error).message
          : "We couldn't send the code. Check your connection and try again.";
      setError(
        /already linked|phone_taken|already.*(phone|number)/i.test(msg)
          ? "That phone number is already linked to another Midora account. Sign in with that account, or use a different number."
          : msg,
      );
      setStage("idle");
    }
  }

  async function handleConfirm(e?: React.FormEvent | React.KeyboardEvent) {
    e?.preventDefault();
    if (code.trim().length < 4) return;
    setError(null);
    setStage("confirming");
    try {
      await confirmCode(code.trim());
      setCode("");
      setStage("idle");
      onSuccess?.();
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err && typeof (err as Error).message === "string"
          ? (err as Error).message
          : "That code doesn't match. Check it and try again.";
      setError(
        /already linked|phone_taken|already.*(phone|number)/i.test(msg)
          ? "That phone number is already linked to another Midora account. Sign in with that account, or use a different number."
          : msg,
      );
      setStage("code");
    }
  }

  if (verified) {
    return (
      <span className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        <MaterialSymbol name="verified" className="!text-sm" />
        Verified
      </span>
    );
  }

  if (stage === "code" || stage === "confirming") {
    return (
      // Nested inside settings forms — use a div (not <form>) to avoid invalid nested-form HTML.
      <div className="flex flex-wrap items-center gap-2">
        <OtpCodeField
          value={code}
          onChange={setCode}
          disabled={stage === "confirming"}
          autoFocus
          className="!h-9 !w-36 !py-1 text-sm tracking-[0.3em]"
        />
        <button
          type="button"
          onClick={handleConfirm}
          disabled={stage === "confirming" || code.trim().length < 6}
          className="dm-pill dm-focus bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {stage === "confirming" ? "Checking…" : "Confirm code"}
        </button>
        <button
          type="button"
          onClick={handleSend}
          disabled={stage === "confirming"}
          className="text-xs font-medium text-muted underline underline-offset-2 disabled:opacity-60"
        >
          Resend code
        </button>
        {error ? <p className="w-full text-xs text-rose-600">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleSend}
        disabled={disabled || stage === "sending"}
        className="dm-pill dm-focus border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-foreground/[0.04] disabled:opacity-60"
      >
        {stage === "sending" ? "Sending…" : "Verify"}
      </button>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
