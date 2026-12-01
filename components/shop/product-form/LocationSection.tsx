import LocationInput from "@/components/LocationInput";
import FormSection, { FieldError, SectionHeading } from "./FormSection";
import type { SectionProps } from "./types";

/** Location (required to publish). Anything else about the listing comes from its category fields. */
export default function LocationSection({
  draft,
  setDraft,
  showErrors,
  errors,
  invalid,
  serverMessage,
  shopLocationLabel,
  verifyHref,
}: SectionProps & { shopLocationLabel: string; verifyHref: string }) {
  return (
    <FormSection invalid={invalid} serverMessage={serverMessage}>
      <SectionHeading title="Location">
        Your area and town, e.g. Ntinda, Kampala. Choose Online if buyers don&apos;t visit you. &ldquo;Uganda&rdquo; alone isn&apos;t enough.
      </SectionHeading>
      <LocationInput
        value={draft.location_name}
        onlineValue="Online"
        onlineLabel="Online"
        onChange={(val) => setDraft((d) => ({ ...d, location_name: val }))}
        placeholder={shopLocationLabel || "e.g. Kisasi, Kampala"}
      />
      <FieldError message={showErrors ? errors.location_name : null} />
      {showErrors && errors.phone ? (
        <p className="text-xs text-[color:var(--error)]">
          {errors.phone}{" "}
          <a href={verifyHref} className="underline">
            Verify now
          </a>
        </p>
      ) : null}
    </FormSection>
  );
}
