const STEPS = [
  { title: "Hide", body: "Expired jobs, paused shops, scam-risk sellers and very incomplete listings never show." },
  { title: "Score", body: "Each listing gets points for quality (complete and checked by AI) and for being new. Once 50 listings are live, quality counts more than newness." },
  { title: "Near the buyer", body: "If a buyer picks an area, listings close to them move up." },
  { title: "Lay out", body: "Home is filled in groups of 20 cards: a mix of types, a limit per seller, a Discovery place and the paid spots." },
];

/** Plain-language summary of how Home orders listings. */
export default function HowHomeRanks() {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-xs sm:p-5">
      <h2 className="text-sm font-semibold">How Home decides the order</h2>
      <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold tabular-nums text-accent">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{s.title}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-muted">
        The settings below change steps 2 to 4. Move one at a time, open Preview feed to see Home change, then save.
      </p>
    </section>
  );
}
