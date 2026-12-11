/**
 * Deterministic local fixture adapter.
 *
 * The UI only talks to this module. Swapping in a real offer service means
 * re-implementing `findActivities` / `findOffer` against a network source and
 * keeping the same return shape — no component changes.
 */
import {
  DEFAULT_MINUTES,
  DEFAULT_QUERY,
  OFFERS,
  SCENARIOS,
  TIME_OPTIONS,
} from "./fixtures.js";

const KEYWORD_GROUPS = [
  ["reggae", ["reggae", "dancehall", "dub", "roots", "ska", "caribbean"]],
  ["tech", ["tech", "technology", "software", "coding", "code", "ai", "gadget", "startup"]],
  ["music", ["music", "song", "songs", "listen", "listening", "playlist", "album"]],
];

function tokenize(query) {
  return new Set(
    query
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter(Boolean),
  );
}

export function detectTags(query = "") {
  const tokens = tokenize(query);
  const tags = new Set();
  KEYWORD_GROUPS.forEach(([tag, words]) => {
    const hit = words.some((word) => tokens.has(word) || tokens.has(`${word}s`));
    if (hit) tags.add(tag);
  });
  return tags;
}

function sortPlanned(a, b) {
  const aRelated = a.visibility === "related" ? 1 : 0;
  const bRelated = b.visibility === "related" ? 1 : 0;
  if (aRelated !== bRelated) return aRelated - bRelated;
  if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
  if (a.rewardCents !== b.rewardCents) return b.rewardCents - a.rewardCents;
  return a.id.localeCompare(b.id);
}

export function findActivities({
  query = DEFAULT_QUERY,
  minutes = DEFAULT_MINUTES,
  videosOnly = false,
  noPurchase = true,
  noSurveys = false,
  scenario = SCENARIOS[0].id,
  includeRelated = false,
} = {}) {
  const tags = detectTags(query);
  const definition = SCENARIOS.find((item) => item.id === scenario) ?? SCENARIOS[0];
  const excluded = new Set(definition.excludedOfferIds);
  const relatedTargets = new Set(definition.relatedToOfferIds);
  const budgetSeconds = minutes * 60;

  const planned = [];
  const untimed = [];
  const hidden = { purchase: 0, type: 0, overTime: 0, scenario: 0, survey: 0 };

  OFFERS.forEach((offer) => {
    if (tags.size > 0 && !offer.tags.some((tag) => tags.has(tag))) return;
    if (excluded.has(offer.id)) {
      hidden.scenario += 1;
      return;
    }
    if (
      offer.visibility === "related" &&
      !(includeRelated && relatedTargets.has(offer.relatedTo))
    ) {
      return;
    }
    if (noPurchase && offer.purchase.required) {
      hidden.purchase += 1;
      return;
    }
    if (videosOnly && offer.type !== "video") {
      hidden.type += 1;
      return;
    }
    if (noSurveys && offer.type === "survey") {
      hidden.survey += 1;
      return;
    }
    if (offer.durationSeconds == null) {
      untimed.push(offer);
      return;
    }
    if (offer.durationSeconds > budgetSeconds) {
      hidden.overTime += 1;
      return;
    }
    planned.push(offer);
  });

  planned.sort(sortPlanned);
  untimed.sort((a, b) => b.rewardCents - a.rewardCents || a.id.localeCompare(b.id));

  const totals = planned.reduce(
    (acc, offer) => ({
      cents: acc.cents + offer.rewardCents,
      seconds: acc.seconds + offer.durationSeconds,
      count: acc.count + 1,
    }),
    { cents: 0, seconds: 0, count: 0 },
  );

  const exclusions = [];
  if (hidden.scenario > 0) {
    exclusions.push(
      `${hidden.scenario} paid reggae ${hidden.scenario === 1 ? "activity is" : "activities are"} turned off by this demo scenario.`,
    );
  }
  if (hidden.purchase > 0) {
    exclusions.push(
      `${hidden.purchase} ${hidden.purchase === 1 ? "activity needs" : "activities need"} a purchase, hidden by No purchase.`,
    );
  }
  if (hidden.type > 0) {
    exclusions.push(
      `${hidden.type} ${hidden.type === 1 ? "activity isn’t" : "activities aren’t"} a video, hidden by Videos only.`,
    );
  }
  if (hidden.survey > 0) {
    exclusions.push(
      `${hidden.survey} ${hidden.survey === 1 ? "survey is" : "surveys are"} hidden by No surveys.`,
    );
  }
  if (hidden.overTime > 0) {
    exclusions.push(
      `${hidden.overTime} ${hidden.overTime === 1 ? "activity needs" : "activities need"} more than your ${minutes}m window.`,
    );
  }

  return {
    query,
    minutes,
    budgetSeconds,
    planned,
    untimed,
    totals,
    hidden,
    exclusions,
    tags: Array.from(tags),
    scenario: definition,
  };
}

export function findOffer(id) {
  return OFFERS.find((offer) => offer.id === id) ?? null;
}

export { DEFAULT_MINUTES, DEFAULT_QUERY, SCENARIOS, TIME_OPTIONS };