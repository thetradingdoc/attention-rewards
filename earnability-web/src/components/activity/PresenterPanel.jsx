import { Check, RotateCcw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { findOffer } from "@/lib/offers/adapter";
import { formatDateTime, formatMoney } from "@/lib/offers/format";
import { confirmAttempt, reverseAttempt } from "@/lib/demo/store";
import StatusChip from "@/components/demo/StatusChip";

function Row({ label, value, mono = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`text-right text-foreground ${mono ? "font-mono text-[11px]" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

export default function PresenterPanel({ attempt }) {
  if (!attempt) return null;

  const offer = findOffer(attempt.offerId);
  const title = offer?.title ?? "Removed offer";
  const provider = offer?.provider ?? "Unknown provider";
  const cents = offer?.rewardCents ?? 0;

  const confirmed = attempt.status === "confirmed";
  const reversed = attempt.status === "reversed";

  const nextStep = reversed
    ? "Reversed. Nothing further happens on this attempt."
    : confirmed
      ? "Confirmed · Pending. One wallet row is pending — check Wallet."
      : "Next: simulate provider confirmation to write one pending wallet row.";

  const handleConfirm = () => {
    confirmAttempt(attempt.id);
    if (confirmed) {
      toast.info("Already confirmed", {
        description: "One attempt keeps one wallet row — no duplicate was added.",
      });
      return;
    }
    toast.success("Confirmed · Pending", {
      description: `${formatMoney(cents)} is pending in your demo wallet.`,
    });
  };

  const handleReverse = () => {
    reverseAttempt(attempt.id);
    toast.success("Attempt reversed", {
      description: "The wallet row now reads Reversed and is no longer pending.",
    });
  };

  return (
    <aside aria-label="Presenter controls" className="lg:sticky lg:top-24">
      <div className="rounded-xl border border-hairline bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Presenter controls
          </p>
          <StatusChip status={attempt.status} />
        </div>

        <p className="mt-2.5 text-[15px] font-semibold leading-snug text-foreground">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {provider} · {formatMoney(cents)}
        </p>

        <p
          aria-live="polite"
          className="mt-3 rounded-lg border border-hairline bg-surface-raised px-3 py-2 text-[11px] leading-relaxed text-muted-foreground"
        >
          {nextStep}
        </p>

        <dl className="mt-3 space-y-1.5 border-t border-hairline pt-3 text-xs">
          <Row label="Started" value={formatDateTime(attempt.startedAt)} />
          {attempt.confirmedAt && (
            <Row label="Confirmed" value={formatDateTime(attempt.confirmedAt)} />
          )}
          {attempt.reversedAt && (
            <Row label="Reversed" value={formatDateTime(attempt.reversedAt)} />
          )}
          <Row label="Attempt ID" value={attempt.id.slice(0, 8)} mono />
        </dl>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={reversed}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Simulate provider confirmation
          </button>
          <button
            type="button"
            onClick={handleReverse}
            disabled={!confirmed}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-hairline bg-surface-raised px-5 text-sm font-semibold text-foreground transition hover:border-pending/40 hover:text-pending focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Simulate reversal
          </button>
        </div>

        {confirmed && (
          <Link
            to="/wallet"
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg text-xs font-semibold text-coral transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            View the pending row in Wallet
          </Link>
        )}

        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          {reversed
            ? "Repeating a reversal does nothing."
            : "Repeating a confirmation, or reloading, never adds a second row."}
        </p>
      </div>
    </aside>
  );
}