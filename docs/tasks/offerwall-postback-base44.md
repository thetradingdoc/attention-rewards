# P0: Deploy Offerwall.me postback on Base44

**Owner:** Earnability Base44/frontend teammate. **Status:** implementation and deployment required. **Blocked task:** Offerwall.me publisher placement registration requires a public HTTPS postback URL.

Published app: https://adorable-focus-earn-flow.base44.app/

## Deliverable

Create a Base44 backend function named `offerwallPostback` and deploy it to the existing Earnability project. Copy the exact function URL from the deployed project, then share it in this PR (URL only, no credentials) for the Offerwall.me Single Postback field.

Official references:
- https://offerwall.me/documentation/postback
- https://offerwall.me/documentation/integration
- https://docs.base44.com/

## Requirements

- Public HTTPS endpoint accessible to the provider without a consumer session; authenticate provider notifications using the official provider specification and secrets stored server-side.
- Preserve the current frontend and Oasis integration. Do not add browser-visible API secrets.
- Use a restricted ProviderTransactions entity or equivalent durable evidence store, scoped by provider/placement/transaction and authenticated user mapping. Separate provider test events from live events and simulated wallet funds.
- Support documented approvals and reversals; quarantine unrecognized events and conflicts; deduplicate retries atomically. If atomic storage is unavailable, do not credit live balances.
- Never credit a click, timer, browser event, or unauthenticated notification. Provider-confirmed rewards are pending evidence, not cleared funds. No live cashout before verified settlement.
- Return the documented acknowledgement only after successful durable handling. Redact sensitive data in logs. Follow actual documentation rather than guessing parameter names or signatures.
- Currency configuration: proposed USD, precision 2, exchange rate 0.7 if accepted by the provider; verify actual configured reward units and cash incentive terms before mapping to wallet cents. Do not apply the revenue split twice.

## Base44 AI prompt

Create and deploy a backend function named offerwallPostback for Earnability. Follow the official Offerwall.me postback documentation, authenticate notifications using server-side secrets, support documented reward approvals and reversals, isolate test and live evidence, prevent duplicate transactions atomically, reject unauthenticated notifications, and keep real cashout disabled. Store verified events in a restricted ProviderTransactions entity. Do not modify existing frontend design. Provide the exact deployed public HTTPS function URL for the Single Postback configuration. If verification cannot be configured yet, keep the function fail-closed and do not claim an operational integration.

## Acceptance criteria

- [ ] Function implemented and deployed on the actual Base44 project.
- [ ] Exact HTTPS endpoint copied from deployment (not an assumed route).
- [ ] Unauthenticated requests rejected; provider test notification accepted only with valid configured authentication.
- [ ] Duplicate delivery cannot add a second reward; reversal recorded safely.
- [ ] Provider test event remains separate from actual earnings.
- [ ] No real funds released; wallet can show verified pending evidence only once supported.
- [ ] Share endpoint URL, deployment status, and redacted test result in this PR; never commit keys.
- [ ] Submit updated export/source to GitHub.

If provider credentials are not yet available, deploy a fail-closed endpoint and mark authenticated testing blocked until placement setup is completed. This PR is a task handoff only, not the function implementation.
