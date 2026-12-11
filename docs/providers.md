# Provider and channel decisions — reviewed Dec 11, 2026
Documentation exists; no account approval, credentials, current inventory or payouts tested. Confirm cash incentives, geographic/device eligibility, allowed traffic/placement, settlement and reversals in writing before live operation.
| Priority | Provider | Integration | Limits |
|---|---|---|---|
| P0 | Lootably | Offers API, approved offerwall/tracking links, postbacks/reporting | publisher placementID/API key; video category documented, no guaranteed music or video inventory |
| P1 | Adscend Media / PixelPointTV | Approved standalone video embed or video category links, offers API if appropriate | account manager/placement approval, content and reward availability; preserve player and attribution |
| Research | Music/audio | Mode Earn/EarnOS, Rewardy, RadioEarn | consumer precedents or partner leads only; no validated third-party per-user cash confirmation API for our app. RadioEarn describes a website API but eligibility, attribution and settlement unverified. No live wallet credit |
| P0 checkout | Tremendous | sandbox order API then approved live reward delivery | sandbox fake funds, live funding/eligibility/fees/payout product rules |
| Optional | BitLabs | surveys/offers | not the music-first focus; human participation and publisher approval |
## Official docs
- Base44: https://base44.com/developers ; https://base44.com/guides/base44-backend-platform ; https://base44.com/guides/application-security
- Lootably: https://documentation.lootably.com/docs/offers-api-guide ; https://documentation.lootably.com/docs/offerwall-integration ; https://documentation.lootably.com/docs/postbacks ; https://documentation.lootably.com/docs/reporting-api
- PixelPointTV: https://helpcenter.adscendmedia.com/hc/en-us/articles/4407785839252-Getting-Started-with-Our-Offer-Wall-and-PixelPointTV
- Oasis: https://joinoasis.com/docs/overview ; https://docs.joinoasis.com/api ; https://docs.joinoasis.com/workspace ; https://docs.joinoasis.com/pricing ; https://docs.joinoasis.com/slack
- Tremendous: https://developers.tremendous.com/docs/quickstart ; https://developers.tremendous.com/docs/sandbox-environment ; https://developers.tremendous.com/reference/create-order
- Music precedents: https://rewardy.io/learn/make-money/listening-to-music ; https://www.google.com/ads/publisher/stories/mode_inc/ ; https://www.radioearn.com/
## Lootably setup
Register publisher; create approved placement and configure currency, terms and user mapping. Use Offers API with placementID/apiKey, filter eligible category/video and geography/device as documented. Retrieve fresh data; preserve tracking URL and provider user ID. Configure provider postback fields including transactionID, userID, reward, revenue, hash, status if supported. Verify exact documented signature and raw fields; use reporting API for reconciliation and reversal/settlement review. Respond with provider-required acknowledgement only after durable handling. Do not infer payout from offered price or click. Follow provider-specific currency conversion and terms; no fixed split assumed.
## Oasis channels
Oasis docs publish REST API with workspace API key and room message endpoints (POST /rooms/{room_id}/messages and GET same; base https://api.joinoasis.com/api/v1). Use mentions to invoke configured teammate and message idempotency key; validate actual response in an isolated room. Oasis materials advertise WhatsApp, iMessage and Slack; availability depends on plan, channel setup and permissions. Web app + private Oasis room first; use Slack or WhatsApp/iMessage only if supported and tested for this account. Instagram consumer messaging and ChatGPT plugin not verified. No claim these channels deliver paid ads directly; send recommendations and authenticated app links only.
## Verified documentation caveats
Lootably postback docs currently state only status 1 (completed) callbacks are sent; reconcile chargebacks via provider reporting and settlement rather than assuming reversal postbacks arrive. Adscend states video activity follows a different payment schedule than other offers. Tremendous lists product-dependent fees; PayPal/Venmo 4% with $0.25 minimum on public pricing, subject to current terms. Always include a fee-free option when required.

## Checkout
Tremendous sandbox is available for test orders (fake money). Configure product and funding source using official docs; choose approved live methods only after approval, verified cleared balance and funding. Payment acceptance is not equivalent to user payouts. No real-money request by AI.
## Open questions
"ACES mining" is not identified from the supplied materials. Obtain exact product/API link and verify terms before considering it; no mining or compute-sharing in MVP. No assumption it is a provider.

## Expanded provider alternatives
See [provider shortlist](provider-shortlist.md) and [registry](../backend/provider_registry.json) for all 12 alternatives plus Lootably, onboarding, test capability and exact implementation status. No new live connections are implied.
