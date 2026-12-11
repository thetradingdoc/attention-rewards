import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Wallet } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import WalletTotals from "@/components/wallet/WalletTotals";
import TransactionRow from "@/components/wallet/TransactionRow";
import { availableCents, pendingCents, useDemoState } from "@/lib/demo/store";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet — Earnability" },
      {
        name: "description",
        content:
          "Demo wallet with pending and available balances and mock transaction history. No real earnings, no cashout.",
      },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const state = useDemoState();
  const pending = pendingCents(state);

  const rows = useMemo(
    () =>
      [...state.transactions].sort((a, b) =>
        b.createdDate.localeCompare(a.createdDate),
      ),
    [state.transactions],
  );

  return (
    <AppShell>
      <div className="space-y-5">
        <header>
          <h1 className="font-heading text-[26px] font-semibold tracking-tight sm:text-[32px]">
            Wallet
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Demo balances from confirmed attempts. No real money, no cashout.
          </p>
        </header>

        <WalletTotals pending={pending} available={availableCents()} />

        <section aria-label="Transaction history">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              History
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {rows.length} {rows.length === 1 ? "row" : "rows"}
            </p>
          </div>

          {rows.length === 0 ? (
            <div className="mt-2.5 rounded-xl border border-hairline bg-surface p-8 text-center">
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-lg border border-hairline text-muted-foreground">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-foreground">
                No wallet history yet
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Confirm a demo attempt in Activity and exactly one pending row
                appears here.
              </p>
              <Link
                to="/activity"
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                Open Activity
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="mt-2.5 space-y-2.5">
              {rows.map((transaction) => (
                <li key={transaction.id}>
                  <TransactionRow transaction={transaction} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}