// How "quality" is worked out, in plain words. Points mirror nestapi `listingQuality` (rules/scoring.ts);
// change both together.

type Row = [string, string];

const KINDS: { title: string; rows: Row[] }[] = [
  {
    title: "Products",
    rows: [
      ["Photos", "30 for 2 or more, 20 for 1"],
      ["Price", "20"],
      ["Area or delivery", "15"],
      ["In stock", "15 (or stock not tracked)"],
      ["Title", "10 for 10+ letters, 5 for 3+"],
      ["Description", "10 for 80+ letters, 5 for 30+"],
    ],
  },
  {
    title: "Services",
    rows: [
      ["Photo", "20 (or 10 for a long description, 150+ letters)"],
      ["Where you work", "20 for service areas, 10 for one place"],
      ["Description", "15 for 80+ letters, half for 30+"],
      ["Price or how you charge", "15"],
      ["Opening hours", "10"],
      ["Title", "10 for 10+ letters, 5 for 3+"],
      ["Every service", "10"],
    ],
  },
  {
    title: "Jobs and opportunities",
    rows: [
      ["Description", "15 for 80+ letters, half for 30+"],
      ["Place or work mode", "15"],
      ["Deadline", "15"],
      ["Requirements", "15"],
      ["Type or organisation", "10"],
      ["Title", "10 for 10+ letters, 5 for 3+"],
      ["Every opportunity", "20"],
    ],
  },
];

/** A closed-by-default note so admins can see exactly how a listing earns its quality score. */
export default function QualityExplainer({ t }: { t: Record<string, number> }) {
  const ai = Math.round(t.AI_QUALITY_SHARE);
  return (
    <details className="group rounded-xl border border-border bg-surface shadow-xs">
      <summary className="dm-focus flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl p-4 sm:p-5">
        <span>
          <span className="block text-sm font-semibold text-foreground">How quality is scored</span>
          <span className="mt-0.5 block text-xs text-muted">Every listing gets a quality score from 0 to 100. Tap to see how.</span>
        </span>
        <span className="shrink-0 text-xs font-medium text-accent group-open:hidden">Show</span>
        <span className="hidden shrink-0 text-xs font-medium text-accent group-open:inline">Hide</span>
      </summary>
      <div className="space-y-5 border-t border-border p-4 text-sm sm:p-5">
        <div className="space-y-1.5 text-foreground/90">
          <p>
            <span className="font-semibold text-foreground">Quality = completeness + the AI check.</span>{" "}
            {ai > 0
              ? `Completeness counts ${100 - ai}% and the AI check counts ${ai}%. Until the AI has checked a listing, completeness counts 100%.`
              : "The AI check is switched off, so quality is completeness only."}
          </p>
          <p className="text-xs text-muted">
            Completeness means the seller filled in what buyers need. It can&apos;t see if a photo is blurry or shows something else; the AI
            check can.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Completeness points (out of 100)</p>
          <div className="mt-2 grid gap-3 lg:grid-cols-3">
            {KINDS.map((k) => (
              <div key={k.title} className="rounded-lg bg-surface-subtle p-3">
                <p className="text-sm font-semibold text-foreground">{k.title}</p>
                <dl className="mt-1.5 space-y-1 text-xs">
                  {k.rows.map(([what, pts]) => (
                    <div key={what} className="flex justify-between gap-3">
                      <dt className="text-foreground/85">{what}</dt>
                      <dd className="text-right tabular-nums text-muted">{pts}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">The AI check</p>
          <p className="mt-1 text-xs leading-relaxed text-foreground/85">
            After a listing goes live, or is edited, AI looks at its photos, title and description and gives a score out of 100: do the
            photos show what the title says, and is the description clear? It runs in the background and is only done again when the
            photos or text change. Older listings are checked a batch at a time each night.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">What the score decides</p>
          <ul className="mt-1.5 grid gap-1.5 text-xs text-foreground/85 sm:grid-cols-2">
            <li>Below {t.QUALITY_MIN}: hidden from Home.</li>
            <li>The first {Math.trunc(t.BLOCK_SIZE)} cards on Home need {t.FIRST_BLOCK_QUALITY_FLOOR}+ (when there are enough).</li>
            <li>Discovery places need {t.DISCOVERY_MIN_QUALITY}+.</li>
            <li>Boosted and sponsored listings need {t.PAID_MIN_QUALITY}+.</li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Checks before a listing goes live</p>
          <p className="mt-1 text-xs leading-relaxed text-foreground/85">
            To post, a product needs 2 photos, a price, a category, an area and a description of at least 2 sentences. Then moderation
            checks for banned words, known bad photos, copies of other listings and photos taken from the internet, plus an AI safety
            check. These stop unsafe or fake listings; the quality score above decides how high the rest go.
          </p>
        </div>
      </div>
    </details>
  );
}
