/**
 * Shared request contract for Oasis ranking.
 *
 * Isomorphic on purpose: the browser builds the request from the visitor's
 * filters, and the server function re-normalizes and re-validates exactly the
 * same fields. Raw free text never leaves the browser — only interests that
 * are already on the allowlist below, a bounded time window, and the existing
 * filter flags.
 */
import { detectTags } from "@/lib/offers/adapter";
import { DEFAULT_MINUTES, SCENARIOS } from "@/lib/offers/fixtures";

export const ALLOWED_INTERESTS = ["reggae", "tech", "music"];

export const MINUTES_MIN = 1;
export const MINUTES_MAX = 120;

export function clampMinutes(value) {
  const minutes = Math.round(Number(value));
  if (!Number.isFinite(minutes)) return DEFAULT_MINUTES;
  return Math.min(MINUTES_MAX, Math.max(MINUTES_MIN, minutes));
}

/** Coerces whatever arrives into the only shape the server will rank against. */
export function normalizeServerInput(input = {}) {
  const interests = Array.from(
    new Set(
      (Array.isArray(input.interests) ? input.interests : []).filter((tag) =>
        ALLOWED_INTERESTS.includes(tag),
      ),
    ),
  ).sort();

  const scenario = SCENARIOS.some((item) => item.id === input.scenario)
    ? input.scenario
    : SCENARIOS[0].id;

  return {
    interests,
    minutes: clampMinutes(input.minutes),
    videosOnly: Boolean(input.videosOnly),
    noPurchase: Boolean(input.noPurchase),
    noSurveys: Boolean(input.noSurveys),
    scenario,
    includeRelated: Boolean(input.includeRelated),
  };
}

/** Browser side: derive allowlisted interests from the query, then normalize. */
export function normalizeRequest({ query = "", ...filters } = {}) {
  const interests = Array.from(detectTags(String(query ?? "").slice(0, 400)));
  return normalizeServerInput({ ...filters, interests });
}

/** Stable key for caching and for detecting that the filters moved on. */
export function requestSignature(normalized) {
  return JSON.stringify([
    normalized.interests,
    normalized.minutes,
    normalized.videosOnly,
    normalized.noPurchase,
    normalized.noSurveys,
    normalized.scenario,
    normalized.includeRelated,
  ]);
}

/** Random correlation id, echoed by the agent and reused on safe retries. */
export function createRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}