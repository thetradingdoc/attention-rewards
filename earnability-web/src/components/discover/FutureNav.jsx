import { Lock } from "lucide-react";

const FUTURE_ITEMS = ["Onboarding", "Payouts"];

export default function FutureNav() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">
        Later passes
      </span>
      {FUTURE_ITEMS.map((label) => (
        <span
          key={label}
          aria-disabled="true"
          className="inline-flex items-center gap-1.5 rounded border border-hairline px-2 py-0.5 text-[11px] text-muted-foreground"
        >
          <Lock className="h-3 w-3" aria-hidden="true" />
          {label}
        </span>
      ))}
    </div>
  );
}