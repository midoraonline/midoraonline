import { CARD } from "@/components/dashboard/ui";

const STEPS = [
  "In Google Cloud, create a service account and download its key (a JSON file).",
  "In the same Google Cloud project, turn on the Search Console API.",
  "In Google Search Console, open the Midora property. Go to Settings, then Users and permissions, and add the service account's email as a user. Restricted access is enough.",
  "On the API server, set GSC_SITE_URL to the property (for example sc-domain:midoraonline.com) and GSC_SERVICE_ACCOUNT_JSON to the key file. Then restart the API.",
  "Come back here and press Sync now.",
];

/** Shown while Google Search Console isn't connected. */
export default function SetupCard() {
  return (
    <section className={`${CARD} mb-8 p-5`} aria-labelledby="seo-setup-title">
      <h2 id="seo-setup-title" className="text-sm font-semibold text-foreground">
        Connect Google Search Console
      </h2>
      <p className="mt-0.5 text-xs text-muted">
        Google data shows here once it&apos;s connected. The Midora search sections below already work.
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-foreground">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
