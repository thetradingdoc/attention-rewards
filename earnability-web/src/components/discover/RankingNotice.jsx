import { Info, Sparkles } from "lucide-react";
import { formatDuration, formatMoney } from "@/lib/offers/format";

const FALLBACK_COPY = {
  not_configured: "Oasis isn’t connected yet, so these are local keyword matches.",
  rate_limited: "The Oasis demo budget is used up for now, so these are local keyword matches.",
  throttle_unavailable: "Oasis ranking is paused right now, so these are local keyword matches.",
  timeout: "Oasis didn’t answer in time, so these are local keyword matches.",
  unavailable: "Oasis couldn’t be reached, so these are local keyword matches.",
  invalid_output: "Oasis sent an answer we couldn’t verify, so these are local keyword matches.",
  no_eligible_offers: null,
};

export default function RankingNotice({ ranking }) {
  if (!ranking) return null;

  const ranked = ranking.source === "oasis" || ranking.source === "cache";

  if (ranked) {
    const totals = ranking.rankedTotals ?? { cents: 0, seconds: 0, count: 0 };
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded border border-primary/40 bg-primary/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-coral">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Ranked by Oasis · Demo offers
        </span>
        <p className="text-[11px] text-muted-foreground tabular">
          {totals.count} {totals.count === 1 ? "pick" : "picks"} ·{" "}
          {formatMoney(totals.cents)} · {formatDuration(totals.seconds)}
          {ranking.source === "cache" ? " · cached answer" : ""}
        </p>
      </div>
    );
  }

  const copy = FALLBACK_COPY[ranking.reason] ?? FALLBACK_COPY.unavailable;
  if (!copy) return null;

  return (
    <div className="flex items-start gap-2 rounded-lg border border-hairline bg-surface-raised/60 px-3 py-2">
      <Info className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Local keyword match
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{copy}</p>
      </div>
    </div>
  );
}