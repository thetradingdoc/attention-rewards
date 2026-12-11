import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, Check, Eye, Play, ShieldCheck, ShoppingBag, X } from "lucide-react";
import { formatDuration, formatMoney, purchaseLabel } from "@/lib/offers/format";
import OfferTypeBadge from "./OfferTypeBadge";

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-hairline bg-ink/60 px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-foreground tabular">{value}</p>
    </div>
  );
}

export default function OfferDetailsSheet({ offer, open, onClose, onStart }) {
  const [view, setView] = useState("details");
  const backRef = useRef(null);

  useEffect(() => {
    if (!open) setView("details");
  }, [open]);

  useEffect(() => {
    if (view === "preview") backRef.current?.focus();
  }, [view]);

  if (!offer) return null;

  const needsPurchase = offer.purchase.required;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed bottom-0 left-0 right-0 z-50 flex max-h-[92vh] flex-col overflow-hidden rounded-t-xl border border-hairline bg-surface shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:max-h-[86vh] sm:w-[560px] sm:max-w-[calc(100vw-3rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline px-4 py-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <OfferTypeBadge type={offer.type} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Demo · No real earnings
                </span>
              </div>
              <DialogPrimitive.Title className="mt-2 font-heading text-lg font-semibold leading-snug tracking-tight">
                {view === "preview" ? "Demo preview" : offer.title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                {offer.provider}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close offer details"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-hairline text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            {view === "details" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <Stat label="Reward" value={formatMoney(offer.rewardCents)} />
                  <Stat
                    label="Length"
                    value={
                      offer.durationSeconds == null
                        ? "Not disclosed"
                        : formatDuration(offer.durationSeconds)
                    }
                  />
                </div>

                <div
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[13px] ${
                    needsPurchase
                      ? "border-pending/30 bg-pending/10 text-pending"
                      : "border-success/30 bg-success/10 text-success"
                  }`}
                >
                  {needsPurchase ? (
                    <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{purchaseLabel(offer)}</span>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {offer.summary}
                </p>

                <p className="rounded-lg border border-hairline px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                  Starting only records a local demo attempt. It never credits your
                  wallet — only presenter confirmation in Activity can do that.
                </p>

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-coral" aria-hidden="true" />
                    Completion terms
                  </h3>
                  <ol className="mt-2.5 space-y-2">
                    {offer.terms.map((term) => (
                      <li
                        key={term}
                        className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                        <span>{term}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-dashed border-primary/40 bg-primary/[0.05] px-4 py-7 text-center">
                  <span className="inline-flex items-center gap-1.5 rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-coral">
                    Demo preview
                  </span>
                  <span className="mx-auto mt-4 grid h-12 w-12 place-items-center rounded-full border border-primary/30 bg-primary/10">
                    <Play className="h-5 w-5 text-coral" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-foreground">
                    This activity isn’t playable in the demo
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                    In the real product this is where you would {offer.previewAction}.
                    Nothing plays or is tracked here, and playback never credits your
                    wallet.
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Labelled as a demo on purpose, so it can’t be mistaken for a real
                  earning.
                </p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-2 border-t border-hairline px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row-reverse">
            {view === "details" ? (
              <button
                type="button"
                onClick={onStart}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Start demo activity
              </button>
            ) : (
              <button
                ref={backRef}
                type="button"
                onClick={() => setView("details")}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to details
              </button>
            )}
            {view === "details" && (
              <button
                type="button"
                onClick={() => setView("preview")}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-hairline bg-surface-raised px-5 text-sm font-semibold text-foreground transition hover:border-primary/30 hover:text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Preview activity
              </button>
            )}
            <DialogPrimitive.Close className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-hairline px-5 text-sm font-semibold text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Close
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}