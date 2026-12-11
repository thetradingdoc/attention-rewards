import { formatDateTime, formatMoney } from "@/lib/offers/format";
import { findOffer } from "@/lib/offers/adapter";
import StatusChip from "@/components/demo/StatusChip";

export default function AttemptCard({ attempt, selected, onSelect }) {
  const offer = findOffer(attempt.offerId);
  const title = offer?.title ?? "Removed offer";
  const provider = offer?.provider ?? "Unknown provider";
  const cents = offer?.rewardCents ?? 0;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`w-full rounded-xl border px-3.5 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        selected
          ? "border-primary/50 bg-primary/[0.07]"
          : "border-hairline bg-surface hover:border-primary/25"
      }`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-foreground">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {provider} · {formatMoney(cents)}
          </span>
        </span>
        <StatusChip status={attempt.status} />
      </span>
      <span className="mt-2 block text-[11px] text-muted-foreground">
        Started {formatDateTime(attempt.startedAt)}
      </span>
    </button>
  );
}