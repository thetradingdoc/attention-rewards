/**
 * Pure financial domain engine. No HTTP routes, provider credentials or payout calls.
 * Input events are internal, trusted, independently reconciled evidence only.
 * An atomic durable append/compare-and-swap is required for every accepted change.
 */
const MODES = new Set(["sandbox", "live"]);
const TYPES = new Set(["reward_confirmed", "reward_cleared", "reward_reversed", "cashout_reserved", "cashout_failed", "cashout_paid"]);
const id = (s) => typeof s === "string" && /^[A-Za-z0-9_.:-]{1,160}$/.test(s);
const money = (v) => Number.isSafeInteger(v) && v > 0 && v <= 100000000;
const add = (a, b) => {
  const n = a + b;
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("balance invariant");
  return n;
};
const empty = () => ({ pending: 0, available: 0, reserved: 0, paid: 0, reversed: 0, debt: 0 });
const requireRule = (condition, message) => { if (!condition) throw new Error(message); };

function checkedEvent(e) {
  requireRule(e && typeof e === "object" && !Array.isArray(e), "invalid event");
  const { eventId, type, userId, mode, reference, cents, evidenceRef } = e;
  requireRule([eventId, userId, reference, evidenceRef].every(id) && MODES.has(mode) && TYPES.has(type) && money(cents), "invalid event");
  return { eventId, type, userId, mode, reference, cents, evidenceRef };
}

/** Replay an account's immutable event history; balance is a projection, never input. */
export function replay(events, userId, mode) {
  requireRule(id(userId) && MODES.has(mode) && Array.isArray(events), "invalid account");
  const balances = empty();
  const rewards = new Map(), payouts = new Map(), seen = new Map();
  for (const input of events) {
    const e = checkedEvent(input);
    requireRule(e.userId === userId && e.mode === mode, "account mismatch");
    const fingerprint = JSON.stringify(e);
    if (seen.has(e.eventId)) {
      requireRule(seen.get(e.eventId) === fingerprint, "event conflict");
      continue;
    }
    seen.set(e.eventId, fingerprint);
    const n = e.cents, key = e.reference;
    const r = rewards.get(key), p = payouts.get(key);
    switch (e.type) {
      case "reward_confirmed":
        requireRule(!r, "reward already recorded");
        rewards.set(key, { cents: n, state: "pending" });
        balances.pending = add(balances.pending, n);
        break;
      case "reward_cleared": {
        requireRule(r?.state === "pending" && r.cents === n, "reward not pending");
        balances.pending = add(balances.pending, -n);
        // Recover outstanding reversal deficits before unlocking more funds.
        const recovered = Math.min(balances.debt, n);
        balances.debt = add(balances.debt, -recovered);
        balances.available = add(balances.available, n - recovered);
        r.state = "cleared";
        break;
      }
      case "reward_reversed": {
        requireRule(r && r.state !== "reversed" && r.cents === n, "reward not reversible");
        if (r.state === "pending") balances.pending = add(balances.pending, -n);
        else {
          const recovered = Math.min(balances.available, n);
          balances.available = add(balances.available, -recovered);
          balances.debt = add(balances.debt, n - recovered);
        }
        balances.reversed = add(balances.reversed, n);
        r.state = "reversed";
        break;
      }
      case "cashout_reserved":
        requireRule(!p && balances.debt === 0 && balances.available >= n, "cashout not eligible");
        balances.available = add(balances.available, -n);
        balances.reserved = add(balances.reserved, n);
        payouts.set(key, { cents: n, state: "reserved" });
        break;
      case "cashout_failed": {
        requireRule(p?.state === "reserved" && p.cents === n, "cashout not reserved");
        balances.reserved = add(balances.reserved, -n);
        const recovered = Math.min(balances.debt, n);
        balances.debt = add(balances.debt, -recovered);
        balances.available = add(balances.available, n - recovered);
        p.state = "failed";
        break;
      }
      case "cashout_paid":
        requireRule(p?.state === "reserved" && p.cents === n, "cashout not reserved");
        balances.reserved = add(balances.reserved, -n);
        balances.paid = add(balances.paid, n);
        p.state = "paid";
        break;
      default: throw new Error("unknown event");
    }
  }
  const confirmedCents = [...rewards.values()].reduce((a,r) => add(a,r.cents),0);
  requireRule(confirmedCents + balances.debt === balances.pending + balances.available + balances.reserved + balances.paid + balances.reversed, "conservation failure");
  return { userId, mode, currency: "USD", balances, confirmedCents, rewards, payouts, seen };
}

export function proposeAppend(history, input, userId, mode) {
  const event = checkedEvent(input);
  requireRule(event.userId === userId && event.mode === mode, "account mismatch");
  const before = replay(history, userId, mode);
  if (before.seen.has(event.eventId)) {
    requireRule(before.seen.get(event.eventId) === JSON.stringify(event), "event conflict");
    return { changed: false, event, projection: before };
  }
  return { changed: true, event, projection: replay([...history, event], userId, mode) };
}

export function walletView(projection, policy = {}) {
  const { minimumCents, feeCents, enabled = false } = policy;
  const valid = money(minimumCents) && Number.isSafeInteger(feeCents) && feeCents >= 0;
  const { balances } = projection;
  return { mode: projection.mode, currency: "USD", balances: { ...balances },
    confirmedCents: projection.confirmedCents,
    cashout: { eligible: enabled === true && valid && balances.debt === 0 &&
      balances.available >= minimumCents && balances.available > feeCents,
      minimumCents: valid ? minimumCents : null, feeCents: valid ? feeCents : null,
      frozen: balances.debt > 0 } };
}
