# P0 — first real Offerwall.me inventory request

Placement shown ACTIVE and credentials issued in the publisher dashboard. No live catalog request has been verified yet. Credentials shown in chat must be rotated and configured directly in the server-side secrets manager, not copied to source or PR comments.

## Base44 teammate / publisher owner
Configure the three newly rotated credentials in the authenticated Base44 server environment. Coordinate names with the existing postback handler, which expects OFFERWALL_ME_POSTBACK_SECRET. The publisher's private placement key is used for postback verification per the official docs. Keep the existing handler fail-closed until durable transaction storage exists.

Use the provider's hosted offerwall or approved read-only catalog API from a real authenticated, opted-in consumer session. Use actual user context, not sample or invented IDs, IP addresses or geography. Follow the current signed-user requirements in https://offerwall.me/documentation/integration and https://offerwall.me/documentation/api. Do not expose bearer tokens, signed launch URLs, raw responses or personal identifiers in logs or PRs. Never perform activity starts or completions in an automated test.

## Backend work
The new backend/offerwall_catalog.py validates provider response envelopes and generates a minimal diagnostic summary (status, section, count, eligible-for-preview count, reward/duration values). It is not an HTTP client or live discovery adapter. It does not accept or output secrets, links or transaction credits. Use it for server-obtained response validation. Unknown durations remain unknown; PTC count does not imply video count. The provider's reward is placement currency; payout is publisher USD. Confirm the agreed consumer redemption conversion before setting cents_per_unit (100 if one configured reward unit equals one USD). Do not apply the 70% share twice if already reflected in reward.

## Acceptance criteria
- [ ] Rotate exposed private secret and bearer token; store only in secure server configuration.
- [ ] Confirm actual placement currency and cash-reward eligibility.
- [ ] Run one real read-only list request using an authenticated consumer's genuine context and provider-supported integration.
- [ ] Share only section, provider status, counts and redacted normalized reward/duration summary; distinguish empty inventory from authentication errors.
- [ ] Confirm provider-hosted offerwall opens for that consumer with no automatic engagement.
- [ ] Do not activate live wallet credits until the documented durable storage, identity mapping and settlement gates are complete.

No actual API request or live reward is claimed by this task. Provider docs: https://offerwall.me/documentation/api and https://offerwall.me/documentation/postback.
