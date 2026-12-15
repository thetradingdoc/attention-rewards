# Earnability
**Earn from activities you actually enjoy.** AI personalizes the experience; humans complete authorized activities; providers confirm rewards.

Madison Avenue Media & Advertising Hackathon · December 11, 2026 · [Otis Richard Jr](https://github.com/thetradingdoc) and [Terry Ndifor](https://github.com/Terrxnce)

**[Open the public Earnability demo](https://adorable-focus-earn-flow.base44.app/)** · [Base44 app source](earnability-web/)

## Solution design

![Attention Rewards — consumer solution architecture](docs/assets/solution-architecture.svg)

[Open full-size architecture image](docs/assets/solution-architecture.svg) · [Technical architecture](docs/architecture.md) · [Product audit & evidence gates](docs/audit.md)

**Current status:** The published Base44 demo ranks mock offers with Oasis and simulates reward confirmation and wallet history. Live provider inventory, verified real rewards, and funded payouts remain pending.

## Product
A mobile-friendly Base44 web app that answers: "I like reggae, have 15 minutes, and want to earn. What can I do?"
The app discovers currently eligible rewarded content and offers, explains their terms, ranks by preferences and expected net earnings, and tracks the user's money from provider confirmation to cashout. It does not need ChatGPT access, a browser extension, an advertiser marketplace, or an AI video generator to work.

### Consumer journey
1. Sign in (Base44). Opt in; choose interests (reggae, music, technology), preferred activity types, available time, country/device, no-spend preference and earning goal.
2. Fetch real eligible inventory from approved providers. Show amount, currency, duration if known, requirements, source, availability, and any spending or subscription conditions.
3. Oasis interprets a natural-language request and ranks the eligible candidates. Never invent music tracks, payment amounts, or availability.
4. User selects an opportunity and completes it personally in the provider-approved player/offerwall or external page.
5. Verified provider callback credits a pending reward. Reconciliation and settlement make eligible funds available.
6. Wallet shows earned, pending, available, cashout-in-progress, paid, reversals and transaction history. User chooses a payout and confirms checkout.
7. Optional: ask Oasis in a private authorized room or supported messaging channel for recommendations or a balance link. The web app remains the financial source of truth.

### Check the five-minute filter in Discover

Use the [demo catalog](earnability-web/src/lib/offers/fixtures.js) in the **Standard** scenario. This check stops at the offer list. It needs no provider account, completed activity or payout.

1. In Discover, enter `technology`, select **5 minutes** and turn on **No purchase**. Leave **Videos only** and **No surveys** off. Select **Find activities**.
2. Check that **Tech Briefing: On-Device AI in 2026** appears. It lasts exactly 300 seconds and lists an estimated $0.08 in demo rewards. **Smart Home Starter Bundle Review** takes only four minutes, but it requires a purchase and should be absent.
3. Turn **No purchase** off. The bundle should appear alongside the briefing. Turn it back on and confirm the bundle disappears again.
4. To check for stale results, request a ranking with **No purchase** off and switch it on while Oasis is responding. A late reply must leave the bundle hidden. If Oasis is unavailable, check the local results and record the live ranking step as untested.

The [filter](earnability-web/src/lib/offers/adapter.js) checks each activity against the time limit. The [Discover page](earnability-web/src/routes/index.jsx) discards rankings when the filters change. The amounts above are sample values and never count as confirmed earnings.

## Reward provider shortlist

Lootably approval is pending. See the [13-provider registration and integration matrix](docs/provider-shortlist.md) and [machine-readable registry](backend/provider_registry.json). Try Offerwall.me and ClixWall first; neither guarantees instant approval. Existing Lootably and EdgeCash adapters remain externally unverified; other providers are planned/research only.

## Stack and priority
| Tool | Role | Status |
|---|---|---|
| Base44 + Tailwind | Responsive UI, authentication, entities, backend functions, secrets | Mandatory; implement first |
| Oasis | Real personalized assistant, recommendation explanations and optional messaging | Mandatory; demonstrate actual agent run |
| Lootably | First approved offer feed, offerwall and conversion postbacks | Public docs available; credentials/approval needed |
| Adscend Media / PixelPointTV | Video-first provider-approved placement | Public integration docs; approval and inventory needed |
| Tremendous | Cashout reward delivery, sandbox first | Documented sandbox; live use/funding subject to approval |
| Transactional ledger | PostgreSQL or equivalent transactional store if Base44 cannot provide atomic writes | Production safety gate |
| Chrome side panel | Optional companion showing same web experience | Stretch, not MVP |

## Build order
P0: Base44 consumer app + real Oasis recommendation + one provider adapter + wallet/checkout sandbox.
P1: Video-specific inventory, reconciled provider callback, payout sandbox receipt, private messaging.
P2: Approved live cashout, audio/music partner, browser companion.
No crypto mining, artificial engagement, B2B marketplace or third-party ad injection in MVP.

## Proof levels
- DEMO: clearly labeled fixture catalog, synthetic callback, test ledger and sandbox payout; no cash claim.
- LIVE INVENTORY: approved provider returns actual eligible offers; no earnings claim.
- CONFIRMED: real human completion and provider-authenticated transaction; show pending/cleared status as reported.
- PAID: actual funded payout and reconciled receipt. Never call a sandbox payout or pending balance cash.
For reggae: show real paid reggae matches only if returned. Otherwise say "No paid reggae available", offer opt-in related categories or an ordinary non-earning listening link.

## Repository guide
- [Product audit and launch gates](docs/audit.md).
- [AGENTS.md](AGENTS.md): engineering instructions and safety gates.
- [SKILLS.md](SKILLS.md): capabilities and tool permissions.
- [PROMPT.md](PROMPT.md): copy into Base44 to build.
- [Solution architecture](docs/architecture.md): pipeline, data contracts, wallet and interfaces.
- [Providers and channels](docs/providers.md): official sources and live-vs-unverified matrix.
- [Demo / test checklist](docs/demo.md): judging walkthrough and proof of money.
- [Base44 prompt shortcut](docs/base44-prompt.md).
- [Environment template](.env.example): secret names only.
- demo/index.html: earlier legacy simulated advertiser demo, not the current consumer MVP; do not present as completed integration.

## Hackathon fit
Challenge and Resources PDFs: choose one track; Base44 and Oasis mandatory; VEED optional. Proposed Track 02 Ads After Search: consumer-controlled sponsored discovery alongside AI-assisted workflows. Track text emphasizes visibility inside AI answers; confirm that independently delivered rewarded recommendations qualify. Full Rules/Judging/Submission tabs were not supplied; verify organizer requirements and eligibility of pre-existing code before submitting.

## Team handoff
Consumer owner: profile, recommendations, provider integrations, wallet and evidence. Teammate: UI/UX, QA and optional licensed media templates if useful. Both use the same contracts. Existing Imagination Studio is not required for this consumer MVP.
No production integrations are connected by these docs. No real earnings have been verified.

## Why this is a business, not another offerwall
The hypothesis is that a preference-aware AI earning feed makes existing rewarded inventory more useful: choose what you enjoy, exclude activities you dislike, plan around available time, see actual reward terms and understand when money is payable. Validate this against a generic feed; don't claim the differentiation is proven. Advertisers receive legitimate, opted-in human activity, not manufactured clicks. No advertiser dashboard is required for MVP.

## Earnings and sustainability
Example fixture only: reggae video $0.05 / 3m, tech video $0.08 / 5m, music survey $0.40 / 7m. Videos-only = $0.13 / 8m; all three = $0.53 / 15m if eligible. These are fictional amounts, not repeatable income or live offers. Measure actual completed rewards per minute and cleared payouts instead.
Platform net contribution = provider revenue − user rewards − payout fees − AI/infrastructure/support costs − reversals and losses. Do not assume a fixed revenue split or promise a daily income. Payout minimum and fee-free option depend on the approved product; batch small payouts only with transparent terms and user consent. See [audit](docs/audit.md).

## Launch gates (today)
- [ ] Approved provider placement, US inventory and reward terms verified.
- [ ] Real Base44 app with consent, Discover, Wallet and Checkout.
- [ ] Real Oasis response for a private test user.
- [ ] One provider-confirmed human activity or clearly labeled fixture event.
- [ ] Duplicate / reversal / failed payout tested.
- [ ] Tremendous sandbox receipt; real payment separately verified if available.
- [ ] Organizer confirms Track 02 fit and full submission rules.

## Working backend implementation
See [backend/README.md](backend/README.md) and [Base44 handoff](docs/backend-handoff.md). Local Python demo API now implements recommendation policy, optional Oasis adapter, Lootably preview adapter, transactional test wallet and simulated cashout. No live provider settlement or real/sandbox payout integration is connected.

## Phase 2 backend
See [provider evidence, sandbox payout and account isolation](docs/backend-phase2.md). Code now includes EdgeCash preview, Lootably report matching, protected multi-account local API and Tremendous testflight order adapter. External calls remain unverified; no live funds or public deployment.

## Backend phase 3
[Dynamic discovery, exact time planner, conversion webhooks and sandbox order persistence](docs/backend-phase3.md). Live inventory now has an explicit no-fallback API; fixtures remain a separate mode. Docker recipe added, not deployed.

## Backend phase 4
[Personalization, adaptive learning and OpenAPI handoff](docs/backend-phase4.md). Natural-language proposals require confirmation, category learning uses explicit feedback, and v4 supports isolated per-user Oasis bindings. Live AI/provider calls remain unverified.

## Provider response readiness
See [phase 5](docs/backend-phase5.md) for four catalog preview normalizers and the configuration readiness command. New providers are not connected to live discovery yet.
