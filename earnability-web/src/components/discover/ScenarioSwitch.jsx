import { FlaskConical } from "lucide-react";
import { SCENARIOS } from "@/lib/offers/fixtures";

export default function ScenarioSwitch({ value, onChange }) {
  const active = SCENARIOS.find((item) => item.id === value) ?? SCENARIOS[0];

  return (
    <div>
      <div className="flex items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Demo scenario
        </p>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Demo scenario">
        {SCENARIOS.map((item) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(item.id)}
              className={`h-11 rounded-lg border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 ${
                selected
                  ? "border-primary/60 bg-primary/12 text-coral"
                  : "border-hairline bg-surface-raised text-muted-foreground hover:border-primary/25 hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        {active.helper}
      </p>
    </div>
  );
}