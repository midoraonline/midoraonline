"use client";

import { Check, Loader2, Plus, Trash2 } from "lucide-react";

import PhoneNumberInput from "@/components/PhoneNumberInput";
import type { Contact } from "@/lib/api/shops";

export const MAX_EXTRA_PHONES = 3;

/** A number buyers can call. WhatsApp is only ever the shop's main, verified number. */
export type ExtraPhone = { value: string; label: string };

export function extraPhonesFromContacts(contacts: Contact[] | null | undefined): ExtraPhone[] {
  return (contacts ?? [])
    .filter((c) => c.value?.trim() && (c.type === "phone" || c.type === "whatsapp"))
    .map((c) => ({ value: c.value.trim(), label: c.label ?? "" }));
}

export function extraPhonesToContacts(phones: ExtraPhone[]): Contact[] {
  return phones
    .filter((p) => p.value.trim())
    .map((p) => ({ type: "phone", label: p.label.trim() || null, value: p.value.trim() }));
}

type Props = {
  value: ExtraPhone[];
  onChange: (next: ExtraPhone[]) => void;
  idPrefix?: string;
  /** The shop's WhatsApp number; typing it again here gets a gentle note. */
  whatsappNumber?: string | null;
  /** With `onSave`, each row gets its own Save button (orange while that number has unsaved changes). */
  savedNumbers?: string[];
  onSave?: (next: ExtraPhone[]) => void;
  saving?: boolean;
};

const digits = (n: string | null | undefined) => (n ?? "").replace(/\D/g, "");

/** Up to three more numbers buyers can call. Calls only: WhatsApp stays on the main, verified number. */
export default function ExtraPhoneNumbers({
  value,
  onChange,
  idPrefix = "extra-phone",
  whatsappNumber,
  savedNumbers,
  onSave,
  saving = false,
}: Props) {
  const wa = digits(whatsappNumber);
  const saved = new Set((savedNumbers ?? []).map(digits));
  const isSaved = (p: ExtraPhone) => saved.has(digits(p.value));
  const remove = (i: number) => {
    const next = value.filter((_, j) => j !== i);
    onChange(next);
    // Removing a number buyers can already see takes effect straight away.
    if (onSave && isSaved(value[i])) onSave(next);
  };
  const update = (i: number, patch: Partial<ExtraPhone>) =>
    onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-foreground">Other numbers for calls</p>
        <span className="text-[11px] tabular-nums text-muted">
          {value.length}/{MAX_EXTRA_PHONES}
        </span>
      </div>
      {value.length === 0 ? (
        <p className="text-xs text-muted">Add another number buyers can call.</p>
      ) : (
        <p className="text-xs text-muted">Buyers can call these numbers. WhatsApp only uses your main number.</p>
      )}
      <ul className="space-y-2">
        {value.map((phone, i) => (
          <li key={i} className="space-y-2 rounded-xl border border-border bg-surface-subtle p-3">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <PhoneNumberInput
                  id={`${idPrefix}-${i}`}
                  value={phone.value}
                  onChange={(v) => update(i, { value: v })}
                />
              </div>
              {onSave ? (
                <SaveButton
                  dirty={!!phone.value.trim() && !isSaved(phone)}
                  saving={saving}
                  onClick={() => onSave(value)}
                />
              ) : null}
              <button
                type="button"
                onClick={() => remove(i)}
                className="dm-focus grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-[color:var(--error-subtle)] hover:text-[color:var(--error)]"
                aria-label="Remove number"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
            {wa && digits(phone.value) === wa ? (
              <p className="text-xs text-[color:var(--warning)]">
                This is already your WhatsApp number. You don&apos;t need to add it again.
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {value.length < MAX_EXTRA_PHONES ? (
        <button
          type="button"
          onClick={() => onChange([...value, { value: "", label: "" }])}
          className="dm-focus inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/10"
        >
          <Plus className="size-3.5" aria-hidden /> Add a number for calls
        </button>
      ) : null}
    </div>
  );
}

function SaveButton({ dirty, saving, onClick }: { dirty: boolean; saving: boolean; onClick: () => void }) {
  if (!dirty) {
    return (
      <span className="inline-flex h-9 shrink-0 items-center gap-1 px-2 text-xs font-semibold text-[color:var(--success)]">
        <Check className="size-3.5" aria-hidden /> Saved
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="dm-focus inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
    >
      {saving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {saving ? "Saving…" : "Save"}
    </button>
  );
}
