import FilterToggle from "./FilterToggle";
import TimeSelector from "./TimeSelector";

export default function ControlsPanel({
  minutes,
  onMinutesChange,
  videosOnly,
  onVideosOnlyChange,
  noPurchase,
  onNoPurchaseChange,
  noSurveys,
  onNoSurveysChange,
}) {
  return (
    <section
      aria-label="Filters"
      className="rounded-xl border border-hairline bg-surface p-3 sm:p-3.5"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Time
          </span>
          <TimeSelector value={minutes} onChange={onMinutesChange} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
          <FilterToggle
            label="Videos only"
            checked={videosOnly}
            onChange={onVideosOnlyChange}
          />
          <FilterToggle
            label="No purchase"
            checked={noPurchase}
            onChange={onNoPurchaseChange}
          />
          <FilterToggle
            label="No surveys"
            checked={noSurveys}
            onChange={onNoSurveysChange}
          />
        </div>
      </div>
    </section>
  );
}