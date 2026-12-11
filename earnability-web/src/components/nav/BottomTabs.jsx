import { Link, useLocation } from "@tanstack/react-router";
import { Compass, ListChecks, Wallet } from "lucide-react";

const TABS = [
  { to: "/", label: "Discover", Icon: Compass },
  { to: "/activity", label: "Activity", Icon: ListChecks },
  { to: "/wallet", label: "Wallet", Icon: Wallet },
];

export default function BottomTabs() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-hairline bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
    >
      <ul className="grid grid-cols-3">
        {TABS.map(({ to, label, Icon }) => {
          const active = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  active ? "text-coral" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}