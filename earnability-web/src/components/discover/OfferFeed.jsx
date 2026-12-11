import { Info } from "lucide-react";
import { formatMoney } from "@/lib/offers/format";
import OfferCard from "./OfferCard";
import RankingNotice from "./RankingNotice";

export default function OfferFeed({
  results,
  minutes,
  ranking,
  onOpenOffer,
  sectionId = "results",
}) {
  const { planned, untimed, totals, exclusions } = results;
  const totalMatches = planned.length + untimed.length;

  // Oasis only reorders what hard eligibility already allowed. Offers it did
  // not pick keep their local order behind the ranked picks.
  const rankedIds = ranking?.offerIds ?? [];
  const reasonsById = ranking?.reasonsById ?? {};
  const ordered =
    rankedIds.length === 0
      ? planned
      : [...planned].sort((a, b) => {
          const aIndex = rankedIds.indexOf(a.id);
          const bIndex = rankedIds.indexOf(b.id);
          return (
            (aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex) -
            (bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex)
          );
        });

  return (
    <section id={sectionId} className="scroll-mt-24 space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Matched activities
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
            {totalMatches === 0
              ? `Nothing matches your ${minutes}m window yet`
              : `${totalMatches} available · ${planned.length} inside your ${minutes}m plan`}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Plan{" "}
          <span className="font-semibold text-foreground tabular">
            {formatMoney(totals.cents)}
          </span>
        </p>
      </header>

      <RankingNotice ranking={ranking} />

      {totalMatches === 0 && (
        <div className="rounded-xl border border-hairline bg-surface p-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            No activities match those filters
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Try turning off Videos only, or give yourself more time.
          </p>
        </div>
      )}

      {planned.length > 0 && (
        <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
          {ordered.map((offer) => (
            <li key={offer.id}>
              <OfferCard
                offer={offer}
                reason={reasonsById[offer.id]}
                onOpen={() => onOpenOffer(offer.id)}
              />
            </li>
          ))}
        </ul>
      )}

      {untimed.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-semibold text-foreground">
              Outside timed totals
            </h3>
            <span className="rounded border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Not counted
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            No published length, so these stay out of your {minutes}m estimate.
          </p>
          <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
            {untimed.map((offer) => (
              <li key={offer.id}>
                <OfferCard offer={offer} onOpen={() => onOpenOffer(offer.id)} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {exclusions.length > 0 && (
        <ul className="space-y-1.5 rounded-xl border border-hairline/70 bg-surface/50 px-3.5 py-3">
          {exclusions.map((line) => (
            <li key={line} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}