# Attention Rewards — Consumer-first
**Earn from activities you actually enjoy.** AI personalizes the experience; humans complete authorized activities; providers confirm rewards.

Madison Avenue Media & Advertising Hackathon · December 11, 2026 · Two-person team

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
