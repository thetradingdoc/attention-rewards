const STATUS_MAP = {
  started: {
    label: "Started",
    tone: "border-hairline bg-surface-raised text-muted-foreground",
  },
  confirmed: {
    label: "Confirmed · Pending",
    tone: "border-pending/40 bg-pending/10 text-pending",
  },
  pending: {
    label: "Pending",
    tone: "border-pending/40 bg-pending/10 text-pending",
  },
  reversed: {
    label: "Reversed",
    tone: "border-hairline bg-surface-raised text-muted-foreground/80",
  },
};

export default function StatusChip({ status, className = "" }) {
  const config = STATUS_MAP[status] ?? STATUS_MAP.started;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${config.tone} ${className}`}
    >
      {config.label}
    </span>
  );
}