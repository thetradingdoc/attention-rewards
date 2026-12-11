import { formatDateTime, formatMoney } from "@/lib/offers/format";
import StatusChip from "@/components/demo/StatusChip";

export default function TransactionRow({ transaction }) {
  const reversed = transaction.status === "reversed";

  return (
    <article className="rounded-xl border border-hairline bg-surface px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-snug text-foreground">
            {transaction.offerTitle}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {transaction.provider} · {formatDateTime(transaction.createdDate)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <p
            className={`text-sm font-semibold tabular ${
              reversed
                ? "text-muted-foreground line-through"
                : transaction.status === "pending"
                  ? "text-pending"
                  : "text-foreground"
            }`}
          >
            {formatMoney(transaction.amountCents)}
          </p>
          <StatusChip status={transaction.status} />
        </div>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-[0.08em]">Ref</span>
        <span className="font-mono text-foreground">{transaction.reference}</span>
        {reversed && transaction.reversedDate && (
          <span className="text-muted-foreground/80">
            · Reversed {formatDateTime(transaction.reversedDate)}
          </span>
        )}
      </p>
    </article>
  );
}