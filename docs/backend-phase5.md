# Phase 5 — provider response contracts and readiness
Four pure preview normalizers added for Offerwall.me, ClixWall, BitLabs and Monlix. These operate on actual provider responses supplied by future approved integrations; no live HTTP client, ad launch, tracking, callback or wallet mutation is included. Preview records deliberately use catalog_preview rather than live_inventory, and contain no tracking links.
## Provider-specific caveats
- Offerwall.me: mandatory signed user identity; placement reward conversion; survey LOI in minutes; PTC type 0 includes iframe/video, not necessarily video. Returned launch links may carry credentials; confirm safe integration with provider.
- ClixWall: new sites are reviewed. Offers listing payout semantics must be verified before treating as user USD; provider's documented user payout and publisher payout are distinct. Dashboard test conversion available.
- BitLabs: points are not USD; explicit conversion required. Multi-event/repeat offers not included in simple preview. Actual display tracking belongs in real UI only.
- Monlix: current user-based API returns single and multi-event campaigns; fixed placement rewards, sale rates and variable rewards distinguished. Unknown time remains unknown. Session/attribution requirements need provider-approved integration.
## Run configuration readiness
python3 -m backend.provider_readiness
Lists missing configuration names and operator approval flags for 13 registered providers. Does not reveal secret values, contact providers, or claim actual approval/credentials verified. Existing Lootably/EdgeCash are the only wired HTTP adapters. Four new preview normalizers are not wired into the live discovery endpoint.
## Official sources
https://doc.offerwall.me/documentation/api
https://clixwall.com/docs/integration
https://clixwall.com/blog/complete-offerwall-integration-guide-developers
https://developer.bitlabs.ai/docs/user-based-offer-api
https://documentation.monlix.com/user-based-api
