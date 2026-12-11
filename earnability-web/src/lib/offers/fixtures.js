/**
 * MOCK FIXTURES — pass 1 only.
 *
 * Everything here is fictional demo data: no network calls, no providers, no
 * real earnings. The UI never reads this file directly; it goes through
 * `adapter.js`, so a real offer service can replace the adapter later without
 * touching any component.
 *
 * Money is stored as integer cents. Durations are exact seconds (or `null`
 * when a provider does not disclose a length).
 */

export const DEFAULT_QUERY =
  "I like reggae and tech, have 15 minutes, and don’t want to spend.";

export const DEFAULT_MINUTES = 15;

export const TIME_OPTIONS = [5, 10, 15, 30];

export const SCENARIOS = [
  {
    id: "standard",
    label: "Standard",
    helper: "Every demo activity is available.",
    excludedOfferIds: [],
    relatedToOfferIds: [],
    notice: null,
  },
  {
    id: "no-paid-reggae",
    label: "No paid reggae",
    helper: "Paid reggae offers are removed from the feed.",
    excludedOfferIds: ["reggae-video-roots"],
    relatedToOfferIds: ["reggae-video-roots"],
    notice: {
      title: "Paid reggae activities are turned off",
      body: "This demo scenario removes paid reggae offers, so your plan estimate only counts what is left.",
      actionLabel: "See related activities",
      resolvedBody: "Related activities are now included below.",
    },
  },
];

export const OFFERS = [
  {
    id: "reggae-video-roots",
    type: "video",
    title: "Roots & Rhythm: Reggae Deep Cuts",
    provider: "Irie Reel Studio",
    summary:
      "Watch a curated set of roots reggae performances, then rate the mix.",
    tags: ["reggae", "music"],
    rewardCents: 5,
    durationSeconds: 180,
    purchase: { required: false, note: "No purchase required" },
    previewAction: "watch the 3 minute reggae set and rate the mix",
    terms: [
      "Watch all 3 minutes in one sitting. Pausing for more than 30 seconds restarts the check.",
      "Keep the player tab in view — the timer pauses when you switch away.",
      "One completion per person. The reward is confirmed after the watch is verified.",
    ],
    visibility: "standard",
  },
  {
    id: "tech-video-on-device-ai",
    type: "video",
    title: "Tech Briefing: On-Device AI in 2026",
    provider: "Northlight Labs",
    summary:
      "A five minute briefing on on-device AI, followed by three short questions.",
    tags: ["tech", "ai"],
    rewardCents: 8,
    durationSeconds: 300,
    purchase: { required: false, note: "No purchase required" },
    previewAction: "watch the 5 minute briefing and answer three questions",
    terms: [
      "Watch the full 5 minutes without skipping ahead.",
      "Answer the three comprehension questions at the end — two of three must be correct.",
      "One completion per person per briefing.",
    ],
    visibility: "standard",
  },
  {
    id: "music-survey-reggae",
    type: "survey",
    title: "Reggae Listening Habits Survey",
    provider: "Cadence Insights",
    summary:
      "Eighteen questions about how you find, stream and share reggae.",
    tags: ["reggae", "music"],
    rewardCents: 40,
    durationSeconds: 420,
    purchase: { required: false, note: "No purchase required" },
    previewAction: "answer the 18 question survey",
    terms: [
      "Answer all 18 questions in one session. Partial responses are not paid.",
      "Straight-lining or contradictory answers fail the quality check.",
      "One completion per person per survey wave.",
    ],
    visibility: "standard",
  },
  {
    id: "reggae-panel-longform",
    type: "audio",
    title: "Long-Form Reggae Listening Panel",
    provider: "Bluewave Audio Research",
    summary:
      "A listening panel with no published length. Paid per completed segment.",
    tags: ["reggae", "music"],
    rewardCents: 75,
    durationSeconds: null,
    durationNote: "The provider does not disclose a length",
    purchase: { required: false, note: "No purchase required" },
    previewAction: "listen to panel segments and log your reactions",
    terms: [
      "Complete at least one full segment to earn the listed reward.",
      "Headphones are required — the panel checks for an audio device.",
      "Segments can be finished across several sessions.",
    ],
    visibility: "standard",
  },
  {
    id: "tech-bundle-purchase",
    type: "offer",
    title: "Smart Home Starter Bundle Review",
    provider: "Kettle & Co. Samples",
    summary:
      "Buy the starter bundle, then review it after a week of real use.",
    tags: ["tech"],
    rewardCents: 120,
    durationSeconds: 240,
    purchase: {
      required: true,
      note: "Requires a $9.99 purchase",
      minSpendCents: 999,
    },
    previewAction: "confirm the purchase and open the review form",
    terms: [
      "Purchase the $9.99 starter bundle from the provider first.",
      "Use the product for seven days, then submit a written review.",
      "The reward is issued after the purchase and review are both verified.",
    ],
    visibility: "standard",
  },
  {
    id: "reggae-related-poll",
    type: "survey",
    title: "Caribbean Music Panel: Quick Poll",
    provider: "Dubline Research",
    summary:
      "A short poll about Caribbean music scenes, related to the reggae activities you asked for.",
    tags: ["reggae", "music"],
    rewardCents: 30,
    durationSeconds: 360,
    purchase: { required: false, note: "No purchase required" },
    previewAction: "answer the 9 question Caribbean music poll",
    terms: [
      "Answer all 9 questions in one session.",
      "Answers are screened for quality before payout.",
      "One completion per person per poll.",
    ],
    visibility: "related",
    relatedTo: "reggae-video-roots",
  },
];