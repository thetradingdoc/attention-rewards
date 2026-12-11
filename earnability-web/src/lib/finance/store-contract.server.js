/**
 * Internal application service, not an exposed endpoint.
 * A real store must supply snapshot and durable atomic compareAndAppend.
 * No in-memory fallback and no live execution in this release.
 */
import { proposeAppend, replay, walletView } from "./ledger.server.js";

export function createFinancialService(store) {
  if (!store || typeof store.snapshot !== "function" || typeof store.compareAndAppend !== "function")
    throw new Error("durable store adapter required");
  return {
    async appendSandboxEvent(userId, event) {
      if (event?.mode !== "sandbox") throw new Error("live writes disabled");
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const snap = await store.snapshot(userId, "sandbox");
        const next = proposeAppend(snap.events, event, userId, "sandbox");
        if (!next.changed) return { changed: false, wallet: walletView(next.projection) };
        // A store must atomically verify revision AND global event uniqueness
        // within its namespace; false means retry after a competing write.
        const committed = await store.compareAndAppend(userId, "sandbox", snap.revision, next.event);
        if (committed === true) return { changed: true, wallet: walletView(next.projection) };
        if (committed !== false) throw new Error("uncertain commit; reconcile before retry");
      }
      throw new Error("concurrent update; retry later");
    },
    async readWallet(userId, mode) {
      const snap = await store.snapshot(userId, mode);
      // No cashout enabled even when reading externally imported evidence.
      return walletView(replay(snap.events, userId, mode));
    },
  };
}
