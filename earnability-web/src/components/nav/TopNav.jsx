import { Link, useLocation } from "@tanstack/react-router";
import { Compass, ListChecks, Wallet } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "Discover", Icon: Compass },
  { to: "/activity", label: "Activity", Icon: ListChecks },
  { to: "/wallet", label: "Wallet", Icon: Wallet },
];

export default function TopNav() {
  const { pathname } = useLocation();

  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 sm:flex">
      {NAV_ITEMS.map(({ to, label, Icon }) => {
        const active = pathname === to;
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:px-3 ${
              active
                ? "bg-primary/12 text-coral"
                : "text-muted-foreground hover:bg-surface-raised hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">{label}</span>
            <span className="sr-only md:hidden">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}