import {
  MAX_BODY_BYTES,
  parsePostbackBody,
  readBoundedText,
  verifyPostbackSignature,
} from "./postback.js";

// Request/response handling for the Offerwall.me postback. Pure and injectable:
// it holds no secret and no storage, so it can be tested without the runtime.
// The route supplies `secret`; the browser never calls any of this.

// Every reply is generic and uncached: no input value, no signature, no field
// name and no failure detail leaves the server, and nothing is logged.
const reply = (status, error, extra = {}) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "cache-control": "no-store", "content-type": "application/json", ...extra },
  });

export const methodNotAllowed = () => reply(405, "method_not_allowed", { allow: "POST" });

const FORM_CONTENT_TYPE = "application/x-www-form-urlencoded";

const isFormRequest = (request) =>
  (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() ===
  FORM_CONTENT_TYPE;

// POST only, raw form body, MD5 signature over subId + transId + reward.
//
// Order matters: without a configured secret the route fails closed before it
// reads anything; when configured, malformed input is 400 and a bad signature
// 401. A missing or placeholder secret never authenticates anything.
//
// After a valid signature this handler still answers 503 and writes nothing.
// This app has no atomic durable store and no authenticated mapping from an
// Offerwall.me subId to an app user (the demo wallet lives in the visitor's
// browser), and `status`/payout are outside the provider signature. A verified
// event is therefore quarantined: it is never applied, never acknowledged with
// 200, and needs independent provider reconciliation before any wallet entry
// could be posted. Until such a store exists the provider retries and we keep
// refusing — never claiming an integration that is not proven.
export async function handlePostback({ request, secret }) {
  if (!request || request.method !== "POST") return methodNotAllowed();

  if (typeof secret !== "string" || secret.trim() === "") return reply(503, "unavailable");
  if (!isFormRequest(request)) return reply(400, "bad_request");

  const body = await readBoundedText(request, MAX_BODY_BYTES);
  if (!body.ok) return reply(400, "bad_request");

  const parsed = parsePostbackBody(body.text);
  if (!parsed.ok) return reply(400, "bad_request");

  if (!verifyPostbackSignature(parsed.fields, secret)) return reply(401, "unauthorized");

  return reply(503, "unavailable");
}