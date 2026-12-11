export default function DemoBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-surface px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
      Demo · No real earnings
    </span>
  );
}