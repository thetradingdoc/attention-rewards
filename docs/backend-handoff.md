# Base44 handoff — consumer recommendation and wallet
## Agent architecture
1. Preference capture in Base44: structured consent, interests, types, time, goal, no_spend. Natural-language onboarding may use Oasis to suggest structured fields; consumer confirms. Current core consumes confirmed structured preferences.
2. Catalog tool: provider adapter normalizes known reward amounts, eligibility, categories and unknown times; fixture catalog separate.
3. Policy engine: deterministic opt-in, activity restrictions, no-spend, prior completion and exact interest filtering.
4. Oasis recommendation: private single-agent room; sanitized catalog and feedback in, unique offer IDs out. Nonce-correlated response; allowlist IDs, validate, compute amount/duration server-side. Fallback is explicitly deterministic. No wallet mutation or task completion tools.
5. Plan builder: ordered greedy time fit, no invented duration; does not claim globally optimal. Feedback saved by offer ID.
6. Wallet independent of agent: provider event (only fixture in current service) -> pending -> cleared -> reserved -> paid/failed; reversal and duplicate protection.
## Local API contract
All endpoints except GET /health require Authorization: Bearer DEMO_API_TOKEN, server-side only. All money integer USD cents, mode demo. Only one local test user; do not deploy publicly.
- GET /health: mode, live_money, oasis_configured.
- GET /v1/catalog: fixture offers.
- POST /v1/recommend: {"profile":{"consent":true,"interests":["reggae","music","technology"],"types":["video","survey"],"minutes":15,"goal":"relevance","no_spend":true}}. Returns ranked, plan, estimated_cents, seconds, exact_interest_matches, unknown_duration_ids, method, agent_message_id, warning.
- POST /v1/feedback: {"offer_id":"demo-reggae","value":1}; -1 dislike, 0 neutral.
- GET /v1/wallet: balances, transactions, payouts.
- POST /v1/demo/complete: {"offer_id":"demo-reggae","confirmed_fixture":true}; duplicate returns credited false. Explicit fixture action, not proof of human engagement.
- POST /v1/demo/settle and /v1/demo/reverse: {"offer_id":"demo-reggae"}.
- POST /v1/demo/cashout: {"id":"<stable UUID>","amount_cents":5,"confirmed_fixture":true}; reserves only.
- POST /v1/demo/cashout-result: {"id":"<same UUID>","success":true}; produces local DEMO receipt; false releases reservation.
## Integration gates
- Actual Oasis room/account test; no message-channel integration yet. Oasis docs: https://docs.joinoasis.com/api.
- Approved Lootably User API credentials and configured reward conversion; confirm actual eligible supply. https://documentation.lootably.com/docs/offers-api-guide. User IP/UA must be trusted and consented, never fabricated. Offer expiration is NOT viewing time.
- Live callbacks and reconciliation not implemented: verify provider event authenticity per official docs, user/placement mapping, event idempotency, settlement/reversal. Keep live disabled.
- Tremendous sandbox order not yet implemented: use approved product, stable external_id, reserve atomically, reconcile order/delivery; no fabricated sandbox receipts. https://developers.tremendous.com/reference/create-order.
- Multi-user Base44 auth, durable transactional backend, production authorization, per-user Oasis room isolation, rate limits and legal/provider approval required before deployment.
## Demo proof
Run tests and local service. Show a 15-minute fixture plan ($0.53 if all three activities chosen); video-only $0.13; audio-only no match. Demonstrate duplicate fixture completion no-op, pending vs cleared, cashout reserve, failure/release or paid local receipt. Do not claim real earnings.
