import { ArrowRight, Info } from "lucide-react";

export default function ScenarioNotice({ notice, resolved, onSeeRelated }) {
  if (!notice) return null;

  return (
    <section
      role="status"
      className="rounded-xl border border-pending/30 bg-pending/[0.07] p-4"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-pending/15 text-pending">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">{notice.title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {resolved ? notice.resolvedBody : notice.body}
          </p>
          {!resolved && (
            <button
              type="button"
              onClick={onSeeRelated}
              className="mt-2.5 inline-flex h-11 items-center gap-2 rounded-lg border border-pending/40 px-3.5 text-xs font-semibold text-pending transition hover:bg-pending/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9"
            >
              {notice.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}