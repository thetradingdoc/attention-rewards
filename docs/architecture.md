# Solution architecture — consumer pipeline

![Consumer solution design](assets/solution-architecture.svg)

Objective: use AI to turn a user's interests and available time into transparent, eligible, human-completed earning opportunities, with auditable payouts.
```mermaid
flowchart TD
 U[Consumer: reggae / videos / 15 min] --> B[Base44 web app: sign-in and consent]
 B --> P[Preference profile]
 B --> F[Authenticated catalog function]
 L[Lootably approved placement] --> F
 V[Adscend PixelPointTV approved video] --> F
 M[Future licensed audio rewards partner] -. not connected .-> F
 F --> N[Normalize and eligibility filter]
 P --> O[Oasis personal earning agent]
 N --> O
 O --> R[Validate IDs and recompute plan]
 R --> D[Personalized discovery feed]
 D --> H[Human opens authorized provider activity]
 H --> C[Provider completion and confirmation]
 C --> W[Authenticated callback / reporting reconciliation]
 W --> T[Transactional append-only ledger]
 T --> A[Base44 wallet: pending / available / paid]
 A --> Q[User-confirmed cashout checkout]
 Q --> S[Tremendous sandbox / approved funded payout]
 S --> T
 A --> I[Read-only scoped wallet assistant]
 O --> I
 I -. linked private channel .-> X[Oasis room / WhatsApp / iMessage / Slack]
```
No direct integration with ChatGPT or Instagram required. Browser side panel optional later; just links to same authenticated app.
## Data model (logical, not generated Base44 schema)
- Profile: user_id, consent_version, interests, allowed_types, locale, device, time_budget_seconds, no_spend, goal, channel_link_status.
- ProviderPlacement: provider, mode, active, supported_regions, allowed_reward_type, terms_version (secret references only).
- Offer: provider, placement, offer_id, title, safe_description, tags, activity_type, duration_seconds nullable, gross_reward_raw, raw_currency, user_reward_minor nullable, payout_currency, required_spend_minor nullable, requirements, eligibility, launch_reference, fetched_at, expiry nullable, mode. Keep provider-specific ID and terms; never fabricate durations or normalize arbitrary points without configured rate.
- Attempt: attempt_id, user_id, provider, offer_id, opaque provider user reference, started_at, status, mode. No private browser history.
- ProviderEvent: provider, placement, transaction_id, event_kind, status, verified_at, raw_amount/currency, event_digest, mode; unique source transaction + event kind/version as applicable. Reconcile status using actual provider semantics; don't assume every provider sends reversal callbacks.
- LedgerEntry: entry_id, user_id, mode, currency, bucket, signed amount_minor, event_ref, created_at; immutable. Unique business event id. Financial transaction with balanced movements and auditable provider revenue.
- Payout: payout_id, user_id, amount_minor, fee_minor, currency, provider_order_id, idempotency_key, status, receipt_ref, mode. Store minimal necessary recipient data.
- PreferenceFeedback: user_id, offer_id, like/skip/completion, created_at, consent; not financial proof.
## Server function contract (proposed app interface)
| Function | Auth / output |
|---|---|
| savePreferences | user; validate allowlist and consent |
| listOffers | user; query approved placement/region/device, normalized eligible offers, freshness |
| recommend | user; call Oasis with sanitized catalog and preferences, validate result |
| startActivity | user; record attempt and return provider-approved launch |
| providerPostback | provider verified; no browser trust, dedup and atomic credit |
| reconcileProvider | restricted operator/job; reporting/settlement/reversal audit |
| getWallet | user; derive per-currency balances and history |
| requestCashout | user confirmed; check threshold, fees, reserve once |
| reconcilePayout | restricted; verify external payout result |
| linkChannel | user authenticated; one-time verified link, revoke |
## Financial lifecycle
Initiated -> provider confirmed/pending -> cleared/available -> reserved for payout -> paid. Rejected or reversed entries offset original credit. On payout failure return reservation once; unknown payout remains reserved pending reconciliation. No negative available spend; freeze/review post-payout reversal deficits. Track gross provider revenue separately from user reward; don't assume fixed 70/30 if provider defines currencyReward. For any split explicitly configured and allowed, deterministic math; account for fees and funding. A $0.05 offer is not $0.05 available until provider clears and funds support it. Never mix currencies. Do not operate stored value or live payouts before legal/provider review.
## Oasis interface
Workspace API key server-side; private user-isolated room; send structured minimal preference/catalog message mentioning configured agent (see provider docs). Read corresponding agent response; validate against catalog/version; avoid shared room cross-user leakage. Only read/recommend tools, no money mutation or human activity completion. Messaging is optional; link channel to account via one-time authenticated challenge; balance summary only in verified private context, otherwise secure app link. No private prompt access.
## Build sequence / structure
Existing files are documentation. Planned generated Base44 tree (adapt to generated app):
```
src/pages/{Onboarding,Discover,Activity,Wallet,Cashout,Settings}
src/components/{OfferCard,RecommendationPlan,WalletSummary,ModeBadge}
base44/entities/{Profile,Offer,Attempt,ProviderEvent,LedgerEntry,Payout,PreferenceFeedback}
base44/functions/{listOffers,recommend,startActivity,providerPostback,getWallet,requestCashout,reconcileProvider,reconcilePayout,linkChannel}
integrations/{lootably,adscend,oasis,tremendous}
tests/{catalog,ranking,ledger,callback,payout,privacy}
```
MVP: one provider and one real Oasis run, not all channels or providers. Base44 UI/auth required even if a separate transactional ledger backend is used. Keep demo data separate.
