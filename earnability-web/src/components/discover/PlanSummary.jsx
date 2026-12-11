import { formatDuration, formatMoney } from "@/lib/offers/format";

export default function PlanSummary({ totals, minutes, planned, untimedCount }) {
  const budgetSeconds = minutes * 60;
  const usedPercent = Math.min(
    100,
    Math.round((totals.seconds / budgetSeconds) * 100),
  );
  const overBudget = totals.seconds > budgetSeconds;

  return (
    <aside aria-label="Plan summary" className="lg:sticky lg:top-24">
      <div className="rounded-xl border border-hairline bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Plan estimate
          </p>
          <span className="rounded border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Demo
          </span>
        </div>

        <p
          className="mt-2 font-heading text-[32px] font-semibold leading-none tracking-tight text-foreground tabular"
          aria-live="polite"
        >
          {formatMoney(totals.cents)}
        </p>
        <p className="mt-1.5 text-xs text-muted-foreground">
          if you finish {totals.count}{" "}
          {totals.count === 1 ? "activity" : "activities"}
        </p>

        <div className="mt-3">
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-raised">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                overBudget ? "bg-pending" : "bg-primary"
              }`}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground tabular">
            <span>{formatDuration(totals.seconds)} listed</span>
            <span>{minutes}m window</span>
          </div>
          {overBudget && (
            <p className="mt-2 text-[11px] leading-relaxed text-pending">
              These add up to more than {minutes}m. Pick one to stay inside your
              window.
            </p>
          )}
        </div>

        <ul className="mt-3 space-y-1.5 border-t border-hairline pt-3">
          {planned.map((offer) => (
            <li
              key={offer.id}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="min-w-0 truncate text-muted-foreground">
                {offer.provider}
              </span>
              <span className="flex shrink-0 items-center gap-2 tabular">
                <span className="text-[11px] text-muted-foreground">
                  {formatDuration(offer.durationSeconds)}
                </span>
                <span className="font-semibold text-foreground">
                  {formatMoney(offer.rewardCents)}
                </span>
              </span>
            </li>
          ))}
          {planned.length === 0 && (
            <li className="text-xs text-muted-foreground">
              No timed activities in this plan yet.
            </li>
          )}
        </ul>

        {untimedCount > 0 && (
          <p className="mt-3 text-[11px] text-muted-foreground">
            {untimedCount} {untimedCount === 1 ? "activity" : "activities"} outside
            timed totals
          </p>
        )}

        <p className="mt-3 border-t border-hairline pt-3 text-[11px] leading-relaxed text-muted-foreground">
          Local demo data. Not a real earning.
        </p>
      </div>
    </aside>
  );
}