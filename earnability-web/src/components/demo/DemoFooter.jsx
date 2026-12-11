import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import DemoBadge from "@/components/discover/DemoBadge";
import FutureNav from "@/components/discover/FutureNav";
import { resetDemo } from "@/lib/demo/store";

export default function DemoFooter() {
  const handleReset = () => {
    resetDemo();
    toast.success("Demo data reset", {
      description: "Attempts, wallet rows and filters are back to the start.",
    });
  };

  return (
    <footer className="border-t border-hairline px-4 py-7 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Earnability · Demo. Fictional providers and rewards — no real earnings,
            no payouts, no cashout.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge />
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-hairline bg-surface-raised px-3 text-xs font-semibold text-foreground transition hover:border-primary/30 hover:text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset demo
            </button>
          </div>
        </div>
        <FutureNav />
      </div>
    </footer>
  );
}