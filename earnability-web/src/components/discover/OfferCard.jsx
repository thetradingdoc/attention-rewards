import { ChevronRight, ShoppingBag } from "lucide-react";
import { formatDuration, formatMoney, purchaseLabel } from "@/lib/offers/format";
import OfferTypeBadge from "./OfferTypeBadge";

export default function OfferCard({ offer, onOpen, reason }) {
  const needsPurchase = offer.purchase.required;
  const isRelated = offer.visibility === "related";

  return (
    <article className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-surface-raised/60">
      <div className="min-w-0 flex-1">
        <h3 className="font-heading text-[15px] font-semibold leading-snug tracking-tight text-foreground">
          {offer.title}
        </h3>

        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs tabular">
          <span className="text-muted-foreground">
            {offer.durationSeconds == null
              ? "Length not disclosed"
              : formatDuration(offer.durationSeconds)}
          </span>
          <span aria-hidden="true" className="text-hairline">
            ·
          </span>
          <span className="font-semibold text-foreground">
            {formatMoney(offer.rewardCents)}
          </span>
          <span aria-hidden="true" className="text-hairline">
            ·
          </span>
          <span className="truncate text-muted-foreground">{offer.provider}</span>
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
          <OfferTypeBadge type={offer.type} />
          <span className="inline-flex items-center gap-1">
            {needsPurchase && (
              <ShoppingBag className="h-3 w-3 text-pending" aria-hidden="true" />
            )}
            {purchaseLabel(offer)}
          </span>
          {isRelated && (
            <span className="rounded border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
              Related
            </span>
          )}
        </div>

        {reason ? (
          <p className="mt-2 border-l-2 border-primary/70 pl-2.5 text-xs leading-relaxed text-muted-foreground">
            {reason}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onOpen}
        aria-label={`View details for ${offer.title}`}
        className="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg border border-hairline px-2.5 text-xs font-semibold text-foreground transition hover:border-primary/50 hover:text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9"
      >
        Details
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </article>
  );
}