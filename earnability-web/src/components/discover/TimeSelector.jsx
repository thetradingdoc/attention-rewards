import { TIME_OPTIONS } from "@/lib/offers/fixtures";

export default function TimeSelector({ value, onChange }) {
  const isCustom = !TIME_OPTIONS.includes(value);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Time available">
        {isCustom && (
          <span
            aria-label={`${value} minutes, custom time from your search`}
            className="inline-flex h-11 items-center rounded-lg border border-dashed border-coral/60 bg-primary/10 px-3 text-xs font-semibold tabular text-coral sm:h-9"
          >
            {value}m
          </span>
        )}
        {TIME_OPTIONS.map((option) => {
          const active = option === value;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option)}
              className={`h-11 rounded-lg border px-3 text-xs font-semibold tabular transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 ${
                active
                  ? "border-primary/60 bg-primary/12 text-coral"
                  : "border-hairline bg-surface-raised text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {option}m
            </button>
          );
        })}
      </div>
      {isCustom && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          <span className="font-semibold text-coral">{value}m</span> custom time
          from your search · pick a chip to override
        </p>
      )}
    </div>
  );
}