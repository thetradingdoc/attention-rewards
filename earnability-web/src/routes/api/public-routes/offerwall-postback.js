import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";
import { handlePostback, methodNotAllowed } from "@/lib/offerwall/postback-handler.js";

// Registered at /api/public-routes/offerwall-postback — public by prefix (the
// provider has no Base44 login), authenticated by the postback signature, and
// fail-closed while the secret or a durable store is missing.
//
// The secret is read here, server-side only. An absent key is the expected
// state and yields 503; there is no placeholder or default.
export async function offerwallPostback({ request }) {
  const secret = await secrets.get("OFFERWALL_ME_POSTBACK_SECRET");
  return handlePostback({ request, secret });
}

export const Route = createFileRoute("/api/public-routes/offerwall-postback")({
  server: {
    handlers: {
      POST: offerwallPostback,
      GET: methodNotAllowed,
      HEAD: methodNotAllowed,
      PUT: methodNotAllowed,
      PATCH: methodNotAllowed,
      DELETE: methodNotAllowed,
      OPTIONS: methodNotAllowed,
    },
  },
});