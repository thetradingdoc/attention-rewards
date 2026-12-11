import { Loader2, Search } from "lucide-react";

const EXAMPLES = [
  "Reggae and tech videos, 8 minutes, no purchases",
  "Music surveys, 15 minutes, no purchases",
];

export default function QueryCard({ value, onChange, onFind, pending = false }) {
  return (
    <section className="relative overflow-hidden rounded-xl border border-hairline bg-surface">
      <div className="pointer-events-none absolute inset-0 glow-accent" aria-hidden="true" />
      <div className="relative p-4 sm:p-5">
        <h1 className="font-heading text-[26px] font-semibold leading-[1.1] tracking-tight sm:text-[34px]">
          Find activities worth your time
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Say what you enjoy and how long you have — one sentence is enough.
        </p>

        <label htmlFor="activity-query" className="sr-only">
          Describe the activities you want
        </label>
        <textarea
          id="activity-query"
          rows={2}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-4 w-full resize-none rounded-lg border border-hairline bg-ink/70 px-3.5 py-3 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-ring/60"
        />

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">
            Try
          </span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onChange(example)}
              className="inline-flex min-h-11 items-center rounded-full border border-hairline px-2.5 py-1 text-left text-[11px] leading-snug text-muted-foreground transition hover:border-primary/40 hover:text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="order-2 text-[11px] leading-relaxed text-muted-foreground sm:order-1">
            Keywords match locally first; Oasis re-ranks what fits.
          </p>
          <button
            type="button"
            onClick={onFind}
            disabled={pending}
            aria-busy={pending}
            className="order-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60 sm:order-2 sm:w-auto"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            {pending ? "Ranking…" : "Find activities"}
          </button>
        </div>
      </div>
    </section>
  );
}