# Final backend integration handoff — Earnability

This PR consolidates PR #3 (catalog response diagnostics) and #4 (financial ledger domain), adds Base44 entity schema proposals, bounded earning-plan optimization, verified-evidence analytics, and a credential-free CI workflow. It does not deploy the app or enable real financial writes.

## Owner: Base44 teammate
1. Merge this consolidated PR after review; avoid separately merging #3/#4 if already included. Preserve current live catalog work and UI.
2. Configure rotated Offerwall.me secrets in Base44, not GitHub. Test actual provider inventory with an authenticated, opted-in user. Keep provider launch and identity rules in the approved integration; no automatic engagement. Distinguish live catalog from fixture mode.
3. Deploy entity definitions after checking Base44 permissions. All new entities have admin-only CRUD by default; any user-facing server function must use requireUser and enforce record ownership before accessing service role. Do not expose entity records directly to the browser. Do not publish financial records until storage guarantees are verified.
4. Map actual catalog records to planning.server.js (launchReady true only for approved human launch, integer rewardCents, durationSeconds null if unknown, tags sourced from catalog, purchase.required null when unknown). Feed only eligible offer IDs and sanitized metadata to Oasis; validate output. Preserve explicit preferences and no-spend constraints. No simulated offers on live failure.
5. Use analytics.server.js only with independently verified, user-scoped evidence. Observed time must be genuine, consented and reliable; do not use ad timers as completion evidence. Null rate means no measured data.
6. Preserve fail-closed public postback. Implement durable authenticated evidence ingestion and independent provider report reconciliation before acknowledging successful deliveries. WalletEvent is a schema proposal, not an atomic ledger implementation. Verify database-level unique identity and atomic compare-and-append; ordinary separate CRUD operations are not adequate. If unavailable use a transactional database for money. Do not migrate browser demo balances.
7. Connect authenticated wallet reads through the financial service contract only after storage tests. Keep live credit and payout disabled until funding, reversals, identity, authorization and cashout policy are verified. Tremendous sandbox adapter is currently Python-only and not deployed; no real payout integration.
8. Run CI and Base44 build/lint; publish, verify and share redacted live inventory counts, real Oasis result, and deployment URL. No private keys in source or logs.

## Backend modules
- finance/ledger.server.js: deterministic balance projection and reversal recovery.
- finance/store-contract.server.js: sandbox-only application service, atomic persistence interface.
- intelligence/planning.server.js: bounded exact known-duration optimization.
- intelligence/analytics.server.js: confirmed/cleared/reversed totals and measured rate.
- backend/offerwall_catalog.py: diagnostics only; not an HTTP client.
- Entity schemas: ConsumerPreferences, ProviderEvidence, RecommendationFeedback, WalletEvent, PayoutRequest.

## Not completed / next acceptance gates
Actual HTTP catalog integration and deployment owned by Base44 teammate; actual durable atomic store and provider settlement require backend + Base44 verification. No provider callback or payout executed. No public mutation endpoints added. No automated reconciliation scheduler, live provider monitoring, messaging or audio integration implemented. CI workflow added but hosted run not yet confirmed. Prediction of completion rates not implemented; no meaningful training data. Full app build depends on existing Base44 package access. This is a consolidated implementation handoff, not proof of production readiness.
