import { Link } from "@tanstack/react-router";
import TopNav from "@/components/nav/TopNav";
import DemoBadge from "./DemoBadge";

export default function BrandHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-ink/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary font-heading text-[17px] font-bold leading-none text-primary-foreground"
          >
            E
          </span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-[15px] font-semibold leading-tight tracking-tight text-foreground">
              Earnability
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:block">
              by Ronin Marketing
            </span>
          </span>
        </Link>

        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <TopNav />
          <DemoBadge />
        </div>
      </div>
    </header>
  );
}