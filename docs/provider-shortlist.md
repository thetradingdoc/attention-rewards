# Reward provider shortlist — December 11, 2026

All 12 alternatives from the consumer-provider search, plus Lootably (13 total). Register in priority order, in parallel where possible. Priority reflects hackathon onboarding preference, not verified inventory or profitability. No provider is confirmed to offer instant approval or same-day cashout.

| Priority | Provider | Activities | Onboarding | Implementation |
|---|---|---|---|---|
| 1 | [Offerwall.me](https://offerwall.me/) | Offers, surveys, paid-to-click ads, tasks | Self-service placement; approval timing unverified | Planned |
| 2 | [ClixWall](https://clixwall.com/get-started) | Offers, surveys, ad visits, tasks | Free publisher signup; active site/app needed; approval timing unverified | Planned |
| 3 | [Offerwall Ad](https://offerwall.ad/publishers) | Offers, surveys, sponsored tasks | Self-service publisher setup; approval timing unverified | Planned |
| 4 | [BitLabs](https://dashboard.bitlabs.ai/) | Surveys, games, offers | Verification required; no guaranteed same-day approval | Planned |
| 5 | [Monlix](https://publisher.monlix.com/) | Video, games, surveys, offers | App/site approval required before API key | Planned |
| 6 | [Offerzy](https://offerzy.io/) | Offers, games, app activities | Application review required per terms | Planned |
| 7 | [ayeT-Studios](https://www.ayetstudios.com/account/login/register) | Rewarded video, surveys, offers | Publisher approval required | Planned |
| 8 | [CPX Research](https://publisher.cpx-research.com/index.php?page=register) | Paid surveys | Publisher approval required | Planned |
| 9 | [TimeWall](https://siteowner.timewall.io/) | Surveys, microtasks, paid ad visits | Approval timing unverified | Research only |
| 10 | [Notik](https://admin.notik.me/publisher-register) | Offers, games | Approval timing unverified | Research only |
| 11 | [CPAlead](https://www.cpalead.com/register/publishers) | Sponsored signups, installs, eligible CPC | Conditional approval; avoid paid/deposit route | Planned |
| 12 | [EdgeCash](https://edgecash.ai/publishers/apply) | Sponsored offers | Approval required | Adapter written; unverified |
| 13 | [Lootably](https://lootably.com/) | Offers, available video activities, surveys | Approval required | Adapter written; unverified |

## Integration details
### Offerwall.me
- [Registration](https://offerwall.me/) · [API / integration documentation](https://doc.offerwall.me/documentation/api) · [Callback / support documentation](https://offerwall.me/documentation/postback)
- Credentials/setup: Public key, bearer token, private placement secret; mandatory signed user identity; user IP.
- Provider test environment: No verified test mode.
- Notes: PTC/offer/survey APIs; configured site currency must be mapped; verified postbacks only.

### ClixWall
- [Registration](https://clixwall.com/get-started) · [API / integration documentation](https://clixwall.com/docs/integration) · [Callback / support documentation](https://clixwall.com/docs/integration)
- Credentials/setup: Publisher website API key; stable authenticated user ID; postback configuration.
- Provider test environment: Dashboard test conversion documented.
- Notes: Offers API and separate click attribution; do not treat click endpoint as a direct launch link; conversion/reversal postbacks.

### Offerwall Ad
- [Registration](https://offerwall.ad/publishers) · [API / integration documentation](https://offerwall.ad/offerwall-api) · [Callback / support documentation](https://offerwall.ad/help)
- Credentials/setup: Scoped publisher API key; placement and postback settings.
- Provider test environment: Not verified.
- Notes: Hosted wall or publisher API; verify payment terms and traffic eligibility.

### BitLabs
- [Registration](https://dashboard.bitlabs.ai/) · [API / integration documentation](https://developer.bitlabs.ai/docs/getting-started) · [Callback / support documentation](https://developer.bitlabs.ai/docs/getting-started)
- Credentials/setup: Placement token and server credentials; callback setup.
- Provider test environment: Provider test offers/survey test mode; dashboard access required.
- Notes: Keep test and live callbacks strictly separate; verify incentive type.

### Monlix
- [Registration](https://publisher.monlix.com/) · [API / integration documentation](https://docs.monlix.com/integrations/api-integration) · [Callback / support documentation](https://docs.monlix.com/)
- Credentials/setup: Approved app ID and user ID; server-side IP and UA; postback credentials.
- Provider test environment: Not verified.
- Notes: Video inventory not guaranteed; exclude multi-goal and unknown spend from initial simple planner.

### Offerzy
- [Registration](https://offerzy.io/) · [API / integration documentation](https://documentation.offerzy.io/) · [Callback / support documentation](https://offerzy.io/support)
- Credentials/setup: Publisher/placement credentials and postback settings; exact fields verify in dashboard.
- Provider test environment: Not verified.
- Notes: Terms: https://offerzy.io/terms ; do not promise immediate live approval.

### ayeT-Studios
- [Registration](https://www.ayetstudios.com/account/login/register) · [API / integration documentation](https://www.ayetstudios.com/openapi/publisher-doc) · [Callback / support documentation](https://docs.ayet.io/)
- Credentials/setup: Approved placement/adslot and API credentials; callback verification.
- Provider test environment: Not verified.
- Notes: Rewarded-video product may have different integration and reward rules from offerwall.

### CPX Research
- [Registration](https://publisher.cpx-research.com/index.php?page=register) · [API / integration documentation](https://cpx-research.com/en/doc.php) · [Callback / support documentation](https://cpx-research.com/en/doc.php)
- Credentials/setup: Approved app/placement credentials and callback secret; verify dashboard fields.
- Provider test environment: Not verified.
- Notes: Human survey responses required; screen-outs possible.

### TimeWall
- [Registration](https://siteowner.timewall.io/) · [API / integration documentation](https://siteowner.timewall.io/) · [Callback / support documentation](https://siteowner.timewall.io/)
- Credentials/setup: Site owner dashboard integration details; verify exact credentials.
- Provider test environment: Not verified.
- Notes: Hosted wall candidate; per-offer inventory API not verified.

### Notik
- [Registration](https://admin.notik.me/publisher-register) · [API / integration documentation](https://notik.me/) · [Callback / support documentation](https://notik.me/)
- Credentials/setup: Publisher dashboard credentials and SDK/offerwall configuration.
- Provider test environment: Not verified.
- Notes: Per-user offer API and exact callback contract require verification.

### CPAlead
- [Registration](https://www.cpalead.com/register/publishers) · [API / integration documentation](https://www.cpalead.com/en/api) · [Callback / support documentation](https://www.cpalead.com/en/api)
- Credentials/setup: Publisher credentials and approved placement; account-specific permissions.
- Provider test environment: Not verified.
- Notes: Do not assume CPC rewards available; verify allowed cash incentives per campaign.

### EdgeCash
- [Registration](https://edgecash.ai/publishers/apply) · [API / integration documentation](https://edgecash.ai/developers) · [Callback / support documentation](https://edgecash.ai/developers)
- Credentials/setup: Publisher ID, API key, reward share, callback settings.
- Provider test environment: Not verified.
- Notes: Existing backend/providers.py inventory adapter; no EdgeCash callback.

### Lootably
- [Registration](https://lootably.com/) · [API / integration documentation](https://documentation.lootably.com/docs/offers-api-guide) · [Callback / support documentation](https://documentation.lootably.com/docs/conversion-webhooks)
- Credentials/setup: API key, placement ID, webhook/postback secret, reward conversion.
- Provider test environment: Not verified.
- Notes: Existing backend/catalog.py and conversions.py; live credentials and settlement unverified.

## Approval and launch checklist
For each candidate, obtain a real publisher account and approved web placement. Confirm cash or cash-equivalent rewards allowed for the exact activity, U.S. availability, payment minimum and settlement window, fee/reversal rules, data-sharing terms, and provider-approved launch flow. Do not pay for registration or deposits without team approval. Configure server-side secrets only after selecting the provider. No automatic ad views, clicks or survey answers. Never convert points to USD without an agreed conversion. Provider-side test events must be isolated from real wallet funds.

## Integration order
1. Offerwall.me and ClixWall — fastest candidates to investigate, not guaranteed approvals. Offerwall.me signed identities are mandatory from October 2026; ClixWall documents a dashboard test conversion.
2. Offerwall Ad and BitLabs — additional self-service and test candidates.
3. Monlix and ayeT — investigate actual rewarded-video placement and availability.
4. Use the first approved provider with eligible live inventory. Implement its exact API, user attribution, and callback verification; then run actual integration test and keep confirmed rewards separate from cleared cash.
5. Other candidates remain discoverable in the machine-readable registry. No unsupported generic API assumptions.

The registry is metadata only, not an earning feed. Existing live discovery currently supports Lootably and EdgeCash only, neither verified with actual credentials. All other providers need provider-specific adapters before activation.
