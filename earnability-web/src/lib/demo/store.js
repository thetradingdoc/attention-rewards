/**
 * Centralized browser-local demo store (pass 2).
 *
 * Everything here is mock presenter state: no backend, no entities, no auth and
 * no money movement. Amounts are integer USD cents. State is persisted to
 * localStorage so a reload keeps the same attempts and wallet rows, and every
 * write goes through one place so confirmation stays idempotent.
 *
 * UI reads it with `useDemoState()`; nothing outside this module touches
 * localStorage or derives wallet totals.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_MINUTES, DEFAULT_QUERY, SCENARIOS } from "@/lib/offers/fixtures";
import { findOffer } from "@/lib/offers/adapter";

const STORAGE_KEY = "attention-rewards:demo:v1";

const DEFAULT_DISCOVER = {
  query: DEFAULT_QUERY,
  minutes: DEFAULT_MINUTES,
  videosOnly: false,
  noPurchase: true,
  noSurveys: false,
  scenario: SCENARIOS[0].id,
  includeRelated: false,
};

// Stable reference: the server snapshot and the first client render must match.
const EMPTY_STATE = {
  discover: DEFAULT_DISCOVER,
  attempts: [],
  transactions: [],
};

let current = null;
const listeners = new Set();

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalize(raw) {
  if (!raw || typeof raw !== "object") return EMPTY_STATE;
  const discover = raw.discover && typeof raw.discover === "object" ? raw.discover : {};
  return {
    discover: { ...DEFAULT_DISCOVER, ...discover },
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
  };
}

function readStoredState() {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

function getState() {
  if (current === null) current = readStoredState();
  return current;
}

function commit(next) {
  current = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: the demo still works for this session, in memory only.
    }
  }
  listeners.forEach((listener) => listener());
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot() {
  return getState();
}

export function getServerSnapshot() {
  return EMPTY_STATE;
}

export function useDemoState() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Discover filters live here so they survive a trip to Activity and back. */
export function setDiscoverFilters(patch) {
  const state = getState();
  commit({ ...state, discover: { ...state.discover, ...patch } });
}

/**
 * Starts a mock attempt for an offer. An attempt already in flight for the same
 * offer is reused, so one offer never stacks up duplicate pending rows.
 */
export function startAttempt(offerId) {
  const state = getState();
  const offer = findOffer(offerId);
  if (!offer) return null;

  const existing = state.attempts.find(
    (attempt) => attempt.offerId === offerId && attempt.status !== "reversed",
  );
  if (existing) return existing;

  const attempt = {
    id: createId(),
    offerId,
    status: "started",
    startedAt: new Date().toISOString(),
    confirmedAt: null,
    reversedAt: null,
    transactionId: null,
  };
  commit({ ...state, attempts: [attempt, ...state.attempts] });
  return attempt;
}

/**
 * Presenter confirmation. Idempotent by attempt ID: repeating it, or doing it
 * again after a reload, never adds a second wallet row.
 */
export function confirmAttempt(attemptId) {
  const state = getState();
  const attempt = state.attempts.find((item) => item.id === attemptId);
  if (!attempt) return null;
  if (attempt.status === "reversed") return attempt;

  const existing = state.transactions.find((txn) => txn.attemptId === attemptId);
  if (attempt.status === "confirmed" && existing) return attempt;

  const now = new Date().toISOString();
  const offer = findOffer(attempt.offerId);
  const transaction =
    existing ?? {
      id: `txn_${attempt.id}`,
      attemptId: attempt.id,
      offerId: attempt.offerId,
      offerTitle: offer?.title ?? "Removed offer",
      provider: offer?.provider ?? "Unknown provider",
      amountCents: Number.isInteger(offer?.rewardCents) ? offer.rewardCents : 0,
      status: "pending",
      createdDate: now,
      reversedDate: null,
      reference: `AR-${attempt.id.slice(0, 8).toUpperCase()}`,
    };

  commit({
    ...state,
    attempts: state.attempts.map((item) =>
      item.id === attemptId
        ? {
            ...item,
            status: "confirmed",
            confirmedAt: item.confirmedAt ?? now,
            transactionId: transaction.id,
          }
        : item,
    ),
    transactions: existing ? state.transactions : [...state.transactions, transaction],
  });
  return attempt;
}

/** Presenter reversal of a confirmed attempt. Repeating it is a no-op. */
export function reverseAttempt(attemptId) {
  const state = getState();
  const attempt = state.attempts.find((item) => item.id === attemptId);
  if (!attempt || attempt.status !== "confirmed") return attempt ?? null;

  const now = new Date().toISOString();
  commit({
    ...state,
    attempts: state.attempts.map((item) =>
      item.id === attemptId
        ? { ...item, status: "reversed", reversedAt: now }
        : item,
    ),
    transactions: state.transactions.map((txn) =>
      txn.attemptId === attemptId
        ? { ...txn, status: "reversed", reversedDate: now }
        : txn,
    ),
  });
  return attempt;
}

export function resetDemo() {
  commit({
    discover: { ...DEFAULT_DISCOVER },
    attempts: [],
    transactions: [],
  });
}

/** Pending total in integer cents. Reversed rows never count. */
export function pendingCents(state) {
  return state.transactions.reduce(
    (total, txn) => (txn.status === "pending" ? total + txn.amountCents : total),
    0,
  );
}

/** Settlement is out of scope, so available is always zero. */
export function availableCents() {
  return 0;
}