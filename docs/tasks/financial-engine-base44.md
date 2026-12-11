# Phase 6 — Base44 financial engine

## Implemented in this PR
Server-side JavaScript domain ledger in earnability-web/src/lib/finance/ledger.server.js and application service contract in store-contract.server.js. No additional Python hosting required. All USD amounts integer cents. Immutable event replay, account/mode isolation, duplicate detection, pending/cleared/reserved/paid/reversed balances, deficit recovery after reversals, configurable cashout eligibility (disabled by default), conservation check and compare-and-append retry contract.

## Storage adapter required before deployment
Base44 teammate and backend owner must choose a durable transactional store with atomic revision compare-and-append and global unique provider/placement/transaction event identities. Do not implement this as separate entity list/create/update operations or a browser localStorage store. Verify atomicity and concurrent writes with the chosen platform; if Base44 cannot guarantee it, keep real funds disabled until an appropriate transactional store is available. Sandbox test double is not a deployed store.

Internal event fields: eventId, type, userId, mode (sandbox or live), reference, cents, evidenceRef. eventId and reference must be generated from canonical server-side identities, never browser-supplied. Store immutable records with monotonically increasing account revision. Provider evidence and financial postings are distinct; independent report/funding reconciliation is required for clearing. Deduplication across accounts must be enforced by the durable store and verified account mapping, not just the account replay. Reject mismatches and hold uncertain outcomes for review.

## Integration handoff
- Preserve existing public postback fail-closed behavior. It is not connected to this engine. Provider signature alone is not sufficient evidence of status/settlement.
- Never permit browser or Oasis to submit reward, settlement, reversal or payout events. Public postback may capture evidence only after authenticated durable handling; operator-controlled reconciliation must substantiate any internal events.
- Wire an authenticated wallet read using requireUser and context.user.id only after the storage adapter and access control tests pass. Return walletView. Do not combine the existing local demo wallet with this store.
- Sandbox append service is internal only; no public mutation endpoints. Live append is explicitly disabled. Real cashout is not implemented; existing Tremendous Python test adapter is separate and not deployed. Fees and minimum must come from approved provider policy, never guessed.
- For reversal after reservation, hold any not-yet-submitted payout for review; if it is already in flight, reconcile external outcome. A failed payout offsets deficits first. No automatic external transfer is performed here.
- No use of provider credentials in this PR.

## Verify
Run from earnability-web:
`node --test src/lib/finance/ledger.test.js`
The test suite uses a local test double for storage concurrency, not proof of durable production atomicity.
Run existing postback tests too:
`node --test src/lib/offerwall/postback.test.js`

## Acceptance gates still pending
Actual durable Base44-compatible storage, ownership mapping, provider-confirmed human completion, independent settlement/funding evidence, authenticated wallet read, payout integration and reconciliation, deployed verification. No real earnings claim. Existing UI and catalog/Oasis work unchanged.
