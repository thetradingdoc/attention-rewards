import { ClipboardList, Headphones, ShoppingBag, Video } from "lucide-react";

const TYPE_MAP = {
  video: { label: "Video", Icon: Video },
  survey: { label: "Survey", Icon: ClipboardList },
  audio: { label: "Audio", Icon: Headphones },
  offer: { label: "Purchase offer", Icon: ShoppingBag },
};

export default function OfferTypeBadge({ type }) {
  const { label, Icon } = TYPE_MAP[type] ?? TYPE_MAP.video;

  return (
    <span className="inline-flex items-center gap-1 rounded border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}