# P0: Complete Offerwall.me ownership verification and credential handoff

Owner: Base44 / Earnability teammate.
Dependency: PR #1 (postback deployment and verification file).
Status: verification file published and checked. Publisher account verification is pending.

## Goal
Unblock the publisher placement so the backend team can test approved, real advertising inventory. Do not change frontend design or enable live wallet credits.

## Task 1 — publish the verification asset
The publisher supplied the verification file in PR #1:
`earnability-web/public/6b1c4155ca51e050a6664b62.html`

Publish the existing asset at this exact public URL:
https://adorable-focus-earn-flow.base44.app/6b1c4155ca51e050a6664b62.html

Preserve filename and file contents. Confirm an unauthenticated GET returns HTTP 200 with the expected file, rather than a login page, SPA shell, redirect or error. If static assets cannot be published from the Base44 export, use Base44's supported website verification mechanism in coordination with the publisher account owner. Do not guess a verification token or change DNS on a domain we do not control.

## Task 2 — publisher account owner verifies
After the deployment is confirmed, the publisher account owner clicks Verify File Upload in Offerwall.me. Record whether the placement is verified or awaiting review. Do not claim that ownership verification equals production approval.

## Task 3 — credential handoff
When Offerwall.me issues placement credentials, the account owner configures them in the appropriate server-side secrets manager. Never paste private credentials into GitHub, PR comments, browser code, screenshots or shared logs. Coordinate the exact configuration names with the backend team; do not send secret values in the PR.
- Public placement/API key
- Private placement secret (and any separately documented postback secret)
- Bearer token, if provided
- Actual configured reward units and exchange rate; verify cash incentives are allowed

The previously deployed postback URL is https://adorable-focus-earn-flow.base44.app/api/public-routes/offerwall-postback . It remains fail-closed until authenticated processing and durable transaction storage are ready. Keep all real wallet credits and live cashouts disabled.

## Acceptance criteria
- [x] Exact verification asset published. On December 11, 2026, an unauthenticated GET returned HTTP 200 and the exact 24 bytes committed in this PR.
- [x] Verification URL and HTTP status recorded here.
- [ ] Publisher owner confirms website verification result.
- [ ] Record placement review/approval status and whether live API access is available.
- [ ] Report which credentials/configuration are available by name only; confirm secure server-side configuration.
- [ ] Confirm agreed cash reward terms and reward-unit mapping.
- [ ] Notify backend team that approved catalog testing can begin, or document remaining blocker.
- [ ] Keep demo and live money separate; no real payouts or automatic paid engagement.

## Handoff boundaries
Base44 teammate owns deployment. Publisher account owner owns provider verification and credential issuance. Backend team owns catalog integration, AI recommendations and financial reconciliation. This PR is a task specification, not evidence of deployment or verification.
