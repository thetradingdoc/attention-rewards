import { ChevronDown, SlidersHorizontal } from "lucide-react";
import ScenarioSwitch from "./ScenarioSwitch";

export default function DemoControls({ scenario, onScenarioChange }) {
  return (
    <details className="group rounded-xl border border-hairline bg-surface">
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        Demo controls
        <span className="ml-auto text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground/70">
          Scenario
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="border-t border-hairline px-3.5 py-3">
        <ScenarioSwitch value={scenario} onChange={onScenarioChange} />
      </div>
    </details>
  );
}