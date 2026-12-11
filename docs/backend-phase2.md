# Phase 2 — provider evidence, sandbox payout and account isolation
Implemented: corrected Lootably response parser; EdgeCash single-event catalog preview with explicit reward share and actual provider duration; Lootably authenticated callback inbox; authenticated conversion reporting reconciliation; separate sandbox payout adapter and lookup; pre-provisioned per-account API tokens; multi-account loopback service.
## Important limits
No live money is credited or cleared. Lootably callback signature does not independently cover all metadata, so callback events are quarantined and matched against authenticated reporting. Conversion report does not prove funding or settlement; missing rows do not imply reversal. Chargeback/funding evidence and operator procedures still needed. EdgeCash postbacks not implemented. Catalog previews remain server-side functions, not publicly exposed consumer routes; live user consent, identity, IP/device and account approval required.
Tremendous adapter targets testflight only. Test order creation/retrieval not live-tested. Successful order does not prove reward redemption, so reservation remains intact and order ID is returned, not marked paid. Unknown outcomes require lookup. No live payout path.
## Run
Configure DEMO_ACCOUNTS_JSON as a JSON object mapping opaque account IDs to separate random 32+ character tokens. Configure separate OPERATOR_TOKEN. Run python3 -m backend.service. Local only, no public deployment. Base44 must authenticate users itself and map to backend credentials in server-side functions. No browser-held API secrets. For real deployment use HTTPS, rate limits, durable single-writer storage or Postgres, production identity validation, provider-specific callback gateway and isolated agent rooms.
## v2 routes
GET /health; GET /v2/catalog; POST /v2/recommend; POST /v2/feedback; GET /v2/wallet; POST /v2/demo/complete, /settle, /reverse (fixture only); GET /v2/provider-evidence (separate live evidence, no payable balance); GET /v2/provider/lootably (approved provider callback); POST /v2/admin/reconcile (operator only, start/end ISO dates, max 31 days); POST /v2/sandbox/cashout (id UUID, amount_cents, confirmed_sandbox true); POST /v2/sandbox/lookup (id UUID). Unknown sandbox results remain reserved. Existing v1 local demo unchanged.
## Next evidence required
Real approved provider credentials, actual inventory and human completion; settlement/funding and reversal data; real Oasis response in dedicated private room; Tremendous sandbox credentials, configured product/funding source and supported amount; deployed auth gateway and Base44 handoff. Audio and messaging remain unverified. No real earnings claim.
## Official docs
https://documentation.lootably.com/docs/offers-api-guide
https://documentation.lootably.com/docs/postbacks
https://documentation.lootably.com/docs/reporting-api
https://edgecash.ai/developers/api/offers
https://developers.tremendous.com/reference/create-order
https://developers.tremendous.com/reference/get-order
