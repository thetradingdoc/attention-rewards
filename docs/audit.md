# Product and implementation audit — Dec 11, 2026
## Findings and decisions
| Gap | Decision / test | Status |
|---|---|---|
| Real supply | One approved placement, timestamped US inventory, video availability, reward/terms and per-user tracking | Blocked on credentials |
| Paid music | No verified per-user reward API; exact genre match only from actual paid metadata; offer unpaid listening separately | Research |
| Unit economics | Track provider revenue minus user reward, payout cost, infrastructure, support and reversals. Do not assume 70/30 or a fixed CPM. | Unmeasured |
| Consumer value | Compare preference-matched vs generic feed; reward per eligible minute, voluntary completion, opt-outs and return rate | Experiment |
| Learning | Explicit likes/skips and preference reset; measurable recommendation improvement, no private prompt collection | Planned |
| Advertiser value | Verified human completion, aggregate quality metrics, voluntary feedback; no fake clicks or unsupported ROI claims | Planned |
| Track fit | Track 02 closest, but external rewards feed may not qualify as visibility inside AI answers; ask organizer before submitting | Unconfirmed |
| Cashout | Test with Tremendous sandbox; production only after provider-approved funded balance, settlement and fees | Sandbox not yet run |
| Code | Docs and local fixture demo only; no Base44 app, provider credentials, real Oasis call or cashout | Not implemented |
| Rules | Challenge and Resources reviewed; Rules/Judging/Submission tabs not supplied | Verify |
## Unit economics (example, not an estimate)
If provider gross revenue per completed offer is $0.10 and approved user reward $0.07, gross spread is $0.03. Subtract all payment fees, AI/API, support, reversals and fraud losses. For 100 identical qualifying completions this is $3 gross spread before costs, not profit. Tremendous pricing advertises 4% PayPal/Venmo fee with $0.25 minimum; check live product and who pays. A $5 payout with $0.25 fee costs 5% of payout; $1 with $0.25 fee costs 25%. Offer a fee-free option per provider requirements and choose a transparent minimum based on actual economics. Do not represent provider receivables as cleared cash. No projection until measured.
## Success metrics
- Actual eligible videos, exact genre matches, zero-match rate and offer freshness.
- Confirmed rewards / human minutes spent; distinguish known-duration plans from observed results.
- Relevance rating, voluntary starts/completions, repeat use and opt-out.
- Confirmed-to-cleared and cleared-to-paid conversion; time to settlement; reversals.
- Net contribution per user after provider fees, payouts, model calls and support; no fabricated engagement.
## Integration order / go-no-go
1. Confirm approved placement and cash rewards permitted; if no, keep fixture demo clearly marked.
2. Run Base44 + Oasis with sanitized real/fixture catalog and verified ranked IDs.
3. Verify one human completion using provider event/report, no timer credit.
4. Test sandbox payout, duplicate event and failed payout. A real payout is separate evidence.
5. Only then investigate music, browser, messaging and additional providers.
## References
- https://documentation.lootably.com/docs/offers-api-guide
- https://documentation.lootably.com/docs/postbacks (currently only status 1 delivered; reconcile chargebacks from reporting rather than assuming callback)
- https://documentation.lootably.com/docs/reporting-api
- https://helpcenter.adscendmedia.com/hc/en-us/articles/4407785839252-Getting-Started-with-Our-Offer-Wall-and-PixelPointTV (video payment schedule differs)
- https://www.tremendous.com/pricing/
- https://help.tremendous.com/hc/en-us/articles/41472317536787-Monetary-reward-options
- https://developers.tremendous.com/docs/sandbox-environment
- https://docs.joinoasis.com/api
