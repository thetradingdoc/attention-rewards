# Phase 3: remove demo coupling
Backend-only handoff; Base44, Oasis setup and provider keys owned by team.
## What changed
- Explicit mode in new discovery API. Live mode never falls back to fixture offers. Per-user provider inventory snapshots with expiry; consent required; launch returns actual provider link only when selected. Live inventory is not earnings.
- Exact bounded 0/1 reward planner for earnings goal; relevance goal prioritizes ranked offers. Unknown time excluded. No hardcoded earning amounts outside fixtures.
- Persisted preferences, feedback, opt-out clearing, user isolation.
- New Lootably conversion webhook supports pending, approved, rejected; check secret/type/placement, deduplicate, record status history, conservative rejection/amount conflict review. No live credit or cashout.
- Sandbox order observation persistence; existing testflight adapter is used, not production payment API. Order execution is not redemption. Reserve funds until reconciliation.
- Docker packaging (local only unless operator supplies trusted gateway and explicitly binds host). No deployment made.
## New API (same per-user Bearer credentials)
POST /v3/profile: structured profile (see v2 recommend), saves consent and preferences.
GET /v3/profile: stored profile.
POST /v3/inventory/refresh: {"provider":"lootably","context":{"ip_address":"<actual public user IP>","user_agent":"<actual browser UA>"}} or EdgeCash {"provider":"edgecash","context":{"country":"US","platform":4}}. Only trusted authenticated Base44 backend, not browser input; user consent mandatory. Enable LIVE_DISCOVERY_ENABLED=yes only when approved. Returns real provider data or error; never mock.
POST /v3/recommend: {"mode":"live_inventory"} or {"mode":"demo"} uses saved preferences and fresh catalog. Without approved inventory returns empty, not fake amounts. If no-spend=true, offers with unknown spend requirements are excluded (provider fields don't prove no-spend).
POST /v3/launch: {"offer_id":"<selected live offer>"} returns provider tracking link; human opens it. No automation.
GET /v3/conversions: per-user provider evidence, zero cleared funds.
POST /v3/provider/lootably: HTTPS conversion webhook, configure LOOTABLY_WEBHOOK_SECRET and approved placement ID. Legacy callback remains v2.
GET /v3/sandbox/orders: recorded test orders and provider status. v2 sandbox create/lookup persist responses. No real payouts.
## Integration and deployment gates
Configure real credentials server-side. Oasis single private configured room is still limited to one test account; true multi-user agent rooms and natural-language parsing remain future work. EdgeCash callback not implemented. Trusted Base44 account mapping and IP provenance must be verified before live traffic. Container packaging not a production deployment, and default listener remains loopback. Never expose fixture write routes as real money. Live settlement evidence (actual provider remittance, chargeback reconciliation, funding), approved payout product and legal review still required. No external calls executed in this phase; unit and local integration tests are not provider certification.
## Docs checked
https://documentation.lootably.com/docs/offers-api-guide
https://documentation.lootably.com/docs/conversion-webhooks
https://docs.joinoasis.com/api
https://developers.tremendous.com/reference/obj-schema-orders-1
