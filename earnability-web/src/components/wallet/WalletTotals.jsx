import { formatMoney } from "@/lib/offers/format";

export default function WalletTotals({ pending, available }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-hairline bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Pending
          </p>
          <span className="rounded border border-pending/40 bg-pending/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-pending">
            Awaiting settlement
          </span>
        </div>
        <p className="mt-2 font-heading text-[32px] font-semibold leading-none tracking-tight text-pending tabular">
          {formatMoney(pending)}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          Confirmed demo attempts. Reversed rows are not counted.
        </p>
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Available
          </p>
          <span className="rounded border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            No cashout
          </span>
        </div>
        <p className="mt-2 font-heading text-[32px] font-semibold leading-none tracking-tight text-success tabular">
          {formatMoney(available)}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          Settlement is out of scope, so this stays $0.00.
        </p>
      </div>
    </div>
  );
}