import type { ReactNode } from "react";
import { BTN_GHOST, BTN_PRIMARY } from "@/components/dashboard/ui";

/** Sticky action bar: above the mobile BottomNav when present, else hugging the viewport. */
export default function SubmitBar({
  mode,
  hasBottomNav,
  saving,
  aiChecking,
  isDirty,
  critical,
  onCancel,
  aiButton,
}: {
  mode: "add" | "edit";
  hasBottomNav: boolean;
  saving: boolean;
  aiChecking: boolean;
  isDirty: boolean;
  critical: boolean;
  onCancel: () => void;
  /** Phone/tablet only: on desktop the AI check sits under the preview. */
  aiButton?: ReactNode;
}) {
  const label = saving
    ? "Saving…"
    : aiChecking
      ? "Checking listing…"
      : mode === "add"
        ? "Post listing"
        : "Save changes";
  return (
    <div
      className={`fixed inset-x-0 z-modal border-t border-border bg-surface/95 py-3 backdrop-blur ${
        hasBottomNav
          ? "bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:bottom-0"
          : "bottom-0 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-row-reverse items-center gap-2 px-4 sm:px-6 lg:px-8">
        <button
          type="submit"
          form="product-form-page"
          disabled={saving || aiChecking || !isDirty || critical}
          title={
            !isDirty ? "No changes to save yet." : critical ? "The AI check found problems. Fix them first." : undefined
          }
          className={`${BTN_PRIMARY} min-w-36`}
        >
          {label}
        </button>
        {aiButton ? <div className="min-w-0 flex-1 sm:max-w-48 sm:flex-none lg:hidden">{aiButton}</div> : null}
        <button type="button" onClick={onCancel} disabled={saving} className={`${BTN_GHOST} mr-auto`}>
          Cancel
        </button>
      </div>
    </div>
  );
}
