import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardList } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import AttemptCard from "@/components/activity/AttemptCard";
import PresenterPanel from "@/components/activity/PresenterPanel";
import { useDemoState } from "@/lib/demo/store";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity — Earnability" },
      {
        name: "description",
        content:
          "Presenter view of your demo attempts and their confirmation state. Mock data only.",
      },
    ],
  }),
  component: ActivityPage,
});

function ActivityPage() {
  const state = useDemoState();
  const [selectedId, setSelectedId] = useState(null);

  const attempts = state.attempts;
  const selected =
    attempts.find((attempt) => attempt.id === selectedId) ?? attempts[0] ?? null;

  return (
    <AppShell>
      <div className="space-y-5">
        <header>
          <h1 className="font-heading text-[26px] font-semibold tracking-tight sm:text-[32px]">
            Activity
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Demo attempts. Starting one never credits the wallet — only presenter
            confirmation does.
          </p>
        </header>

        {attempts.length === 0 ? (
          <section className="rounded-xl border border-hairline bg-surface p-8 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-lg border border-hairline text-muted-foreground">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              No demo attempts yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Open an activity on Discover and choose Start demo activity to create
              your first mock attempt.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Go to Discover
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section aria-label="Demo attempts">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Attempts · {attempts.length}
              </h2>
              <ul className="mt-2.5 space-y-2.5">
                {attempts.map((attempt) => (
                  <li key={attempt.id}>
                    <AttemptCard
                      attempt={attempt}
                      selected={selected?.id === attempt.id}
                      onSelect={() => setSelectedId(attempt.id)}
                    />
                  </li>
                ))}
              </ul>
            </section>

            <PresenterPanel attempt={selected} />
          </div>
        )}
      </div>
    </AppShell>
  );
}