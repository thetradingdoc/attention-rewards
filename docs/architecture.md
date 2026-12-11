# Solution design
```mermaid
flowchart LR
 subgraph Consumer
 U[AI user] --> C[Chrome side panel]
 C --> W[Base44 rewards wallet]
 end
 subgraph Business
 B[Advertiser] --> M[Base44 campaign manager]
 M --> V[Creative studio / optional VEED]
 V --> R[Human creative approval]
 end
 subgraph Core
 R --> D[Funded campaign database]
 D --> A[Ad serving and eligibility API]
 C <--> A
 A --> L[Atomic rewards ledger]
 L --> W
 L --> P[Manual payout / approved payout API]
 L --> N[Aggregate analytics]
 N --> O[Oasis campaign analyst]
 O --> M
 end
```
## Interfaces
Consumer: consent, interests (user-selected), campaign card, reward amount, completion, balance, withdrawal history.
Advertiser: brief, creative URL, budget, reward terms, approval, spend, completed engagements.
Server: campaign funding status, authenticated session, eligibility, time and frequency checks, unique completion ID; atomically debit campaign and credit user/platform in integer cents. Never trust a client-provided reward. A timer proves exposure eligibility, not human attention. No paid clicks, no private prompts, no modifications to third-party ads.
Prototype: demo mode is separated from real funds; payout only after confirmed sponsor funding and review. Production requires approved payment provider, fraud review, privacy and platform compliance.
Creative contract: campaign_id, headline, media_url, landing_url, approved, duration_seconds. Tailwind is UI styling; model inference is a separate backend.
