export default function FilterToggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-11 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 ${
        checked
          ? "border-primary/50 bg-primary/10 text-coral"
          : "border-hairline bg-surface-raised text-muted-foreground hover:border-primary/25 hover:text-foreground"
      }`}
    >
      <span
        className={`relative h-3.5 w-6 shrink-0 rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-white/20"
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 h-2.5 w-2.5 rounded-full transition-all ${
            checked ? "left-3 bg-primary-foreground" : "left-0.5 bg-white/70"
          }`}
        />
      </span>
      {label}
    </button>
  );
}