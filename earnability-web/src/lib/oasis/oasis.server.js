/**
 * Server-only Oasis REST integration.
 *
 * Everything privileged lives here: the API key never reaches the browser, and
 * the catalog, eligibility rules and totals are always read from the canonical
 * fixtures — never from the agent's answer.
 */
import { secrets } from "base44:runtime";
import { findActivities } from "@/lib/offers/adapter";
import { normalizeServerInput, requestSignature } from "@/lib/oasis/contract";

const API_BASE = "https://api.joinoasis.com/api/v1";

const CALL_TIMEOUT_MS = 10000;
const POLL_INTERVAL_MS = 1500;
const POLL_DEADLINE_MS = 25000;
const POLL_LIMIT = 30;

const CACHE_TTL_MS = 120000;
const MAX_PICKS = 10;

// Small global demo budget: real Oasis calls per UTC hour, across all visitors.
const DEMO_BUDGET_PER_HOUR = 12;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reads the three Oasis secrets. Returns null when the integration is not set up. */
export function getOasisConfig() {
  const apiKey = secrets.get("OASIS_API_KEY");
  const agentId = secrets.get("OASIS_AGENT_ID");
  const roomId = secrets.get("OASIS_ROOM_ID");
  if (!apiKey || !agentId || !roomId) return null;
  return { apiKey, agentId, roomId };
}

// ---------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------

const catalogEntry = (offer) => ({
  id: offer.id,
  type: offer.type,
  title: offer.title,
  provider: offer.provider,
  topics: offer.tags,
  durationSeconds: offer.durationSeconds,
  rewardCents: offer.rewardCents,
  purchaseRequired: offer.purchase.required,
});

export function buildContent({ requestId, normalized, offers }) {
  const request = {
    requestId,
    interests: normalized.interests,
    minutes: normalized.minutes,
    videosOnly: normalized.videosOnly,
    noPurchase: normalized.noPurchase,
    noSurveys: normalized.noSurveys,
    scenario: normalized.scenario,
    includeRelated: normalized.includeRelated,
  };

  return [
    "You rank demo activities for a rewards app. Reply with JSON only: no prose, no markdown fences.",
    "",
    'Shape: {"requestId":"<copied exactly from the request>","offerIds":["<catalog id>"],"reasonsById":{"<catalog id>":"<one short plain-text sentence>"}}',
    "",
    "Rules:",
    `- offerIds must be unique ids taken only from the CATALOG below, best match first, at most ${MAX_PICKS}.`,
    `- Only pick offers whose durationSeconds is at most ${normalized.minutes * 60} (the requested minutes in seconds).`,
    "- Honour videosOnly (video offers only), noSurveys (no survey offers), noPurchase (no purchase required) and the scenario flag exactly as given.",
    "- reasonsById may only use ids you returned; each reason is plain text, one short sentence, no URLs, no HTML.",
    "- Never invent offers, rewards, durations, providers or prices, and never change the catalog values.",
    "- Do not use tools, browse, or take any external action. This is a ranking answer only.",
    "",
    "REQUEST",
    JSON.stringify(request),
    "",
    "CATALOG",
    JSON.stringify(offers.map(catalogEntry)),
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Oasis transport
// ---------------------------------------------------------------------------

const messagesUrl = (roomId, query = "") =>
  `${API_BASE}/rooms/${encodeURIComponent(roomId)}/messages${query}`;

async function postMessage({ config, content, requestId }) {
  const response = await fetch(messagesUrl(config.roomId), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": config.apiKey,
    },
    body: JSON.stringify({
      content,
      mentions: [config.agentId],
      idempotency_key: requestId,
    }),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`oasis_post_${response.status}`);
}

function readMessages(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.messages)) return payload.messages;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

async function listMessages({ config }) {
  const response = await fetch(messagesUrl(config.roomId, `?limit=${POLL_LIMIT}`), {
    headers: { "X-API-Key": config.apiKey },
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const payload = await response.json().catch(() => null);
  return readMessages(payload);
}

/** Only an agent message whose JSON echoes our requestId counts as an answer. */
function parseAgentAnswer(message) {
  const senderType = String(
    message?.sender_type ?? message?.senderType ?? "",
  ).toLowerCase();
  if (senderType !== "agent") return null;

  const raw =
    typeof message?.content === "string"
      ? message.content
      : (message?.content?.text ?? message?.content);
  if (!raw) return null;
  if (typeof raw === "object") return raw;

  const text = String(raw).replace(/```json/gi, "```").trim();
  const candidates = [text];
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(text.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    } catch {
      // not this candidate
    }
  }
  return null;
}

/** Polls the room, bounded to ~25s, and returns the first correlated answer. */
async function pollForAnswer({ config, requestId, startedAt }) {
  const deadline = startedAt + POLL_DEADLINE_MS;
  let detail = "no_correlated_agent_message";
  let first = true;

  while (Date.now() < deadline) {
    if (!first) await sleep(POLL_INTERVAL_MS);
    first = false;

    const messages = await listMessages({ config }).catch(() => null);
    if (!messages) {
      detail = "oasis_list_failed";
      continue;
    }

    for (const message of messages) {
      const answer = parseAgentAnswer(message);
      if (!answer) continue;
      if (String(answer.requestId ?? "") !== requestId) continue; // never a latest-reply guess
      return { answer, detail: "matched" };
    }
  }

  return { answer: null, detail: Date.now() >= deadline ? "timeout" : detail };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function plainText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

/**
 * Keeps only ids that survive hard eligibility, and recomputes money and time
 * from the canonical catalog. The answer can never introduce an offer or a total.
 */
export function validateAnswer({ answer, requestId, offers }) {
  if (!answer || String(answer.requestId ?? "") !== requestId) {
    return { ok: false, detail: "request_id_mismatch" };
  }
  if (!Array.isArray(answer.offerIds)) {
    return { ok: false, detail: "offer_ids_missing" };
  }

  const byId = new Map(offers.map((offer) => [offer.id, offer]));
  const seen = new Set();
  const offerIds = [];

  for (const candidate of answer.offerIds) {
    if (typeof candidate !== "string") continue;
    const id = candidate.trim();
    if (!byId.has(id) || seen.has(id)) continue;
    seen.add(id);
    offerIds.push(id);
    if (offerIds.length >= MAX_PICKS) break;
  }

  if (offerIds.length === 0) return { ok: false, detail: "no_eligible_picks" };

  const reasons = answer.reasonsById;
  const reasonsById = {};
  if (reasons && typeof reasons === "object") {
    for (const id of offerIds) {
      const reason = plainText(reasons[id]);
      if (reason) reasonsById[id] = reason;
    }
  }

  const rankedTotals = offerIds.reduce(
    (acc, id) => {
      const offer = byId.get(id);
      return {
        cents: acc.cents + offer.rewardCents,
        seconds: acc.seconds + offer.durationSeconds,
        count: acc.count + 1,
      };
    },
    { cents: 0, seconds: 0, count: 0 },
  );

  return { ok: true, offerIds, reasonsById, rankedTotals };
}

// ---------------------------------------------------------------------------
// Global throttle + short cache (fail closed)
// ---------------------------------------------------------------------------

const hourKey = (date) => date.toISOString().slice(0, 13);

async function takeBudget(getBase44, requestId) {
  const serviceRole = getBase44().asServiceRole;
  const windowKey = hourKey(new Date());
  const page = await serviceRole.entities.OasisBudget.filter(
    { window_key: windowKey },
    { sort: "-created_date", limit: 1 },
  );
  const record = Array.isArray(page) ? page[0] : page?.items?.[0];

  if (!record) {
    await serviceRole.entities.OasisBudget.create({
      window_key: windowKey,
      count: 1,
      last_at: new Date().toISOString(),
      last_request_id: requestId,
    });
    return { allowed: true };
  }

  const count = Number(record.count) || 0;
  if (count >= DEMO_BUDGET_PER_HOUR) return { allowed: false };

  await serviceRole.entities.OasisBudget.update(record.id, {
    count: count + 1,
    last_at: new Date().toISOString(),
    last_request_id: requestId,
  });
  return { allowed: true };
}

// Per-isolate and deliberately short lived: an exact repeat of the same
// normalized request is served without spending the demo budget again.
const cache = new Map();

function readCache(signature) {
  const hit = cache.get(signature);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    cache.delete(signature);
    return null;
  }
  return hit.payload;
}

function writeCache(signature, payload) {
  if (cache.size > 200) cache.clear();
  cache.set(signature, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

const localResult = (requestId, reason, detail) => ({
  source: "local",
  reason,
  detail,
  requestId,
  offerIds: [],
  reasonsById: {},
  rankedTotals: { cents: 0, seconds: 0, count: 0 },
});

export async function rankOffers({ input, getBase44 }) {
  const normalized = normalizeServerInput(input);
  const requestId = input.requestId;
  const signature = requestSignature(normalized);

  // Hard eligibility is the same code path the feed uses; the agent can only
  // reorder what is already allowed.
  const eligibility = findActivities({
    query: normalized.interests.join(" "),
    minutes: normalized.minutes,
    videosOnly: normalized.videosOnly,
    noPurchase: normalized.noPurchase,
    noSurveys: normalized.noSurveys,
    scenario: normalized.scenario,
    includeRelated: normalized.includeRelated,
  });
  const offers = eligibility.planned;

  if (offers.length === 0) {
    return localResult(requestId, "no_eligible_offers", "nothing_to_rank");
  }

  const cached = readCache(signature);
  if (cached) return { ...cached, source: "cache", requestId };

  const config = getOasisConfig();
  if (!config) return localResult(requestId, "not_configured", "secrets_missing");

  try {
    const budget = await takeBudget(getBase44, requestId);
    if (!budget.allowed) {
      return localResult(requestId, "rate_limited", "demo_budget_spent");
    }
  } catch {
    return localResult(requestId, "throttle_unavailable", "budget_check_failed");
  }

  const startedAt = Date.now();

  try {
    await postMessage({
      config,
      content: buildContent({ requestId, normalized, offers }),
      requestId,
    });
  } catch (error) {
    return localResult(requestId, "unavailable", String(error?.message ?? "post_failed"));
  }

  const { answer, detail } = await pollForAnswer({ config, requestId, startedAt });
  if (!answer) {
    return localResult(requestId, detail === "timeout" ? "timeout" : "unavailable", detail);
  }

  const validated = validateAnswer({ answer, requestId, offers });
  if (!validated.ok) return localResult(requestId, "invalid_output", validated.detail);

  const payload = {
    source: "oasis",
    requestId,
    offerIds: validated.offerIds,
    reasonsById: validated.reasonsById,
    rankedTotals: validated.rankedTotals,
    checkedAt: new Date().toISOString(),
  };
  writeCache(signature, payload);
  return payload;
}