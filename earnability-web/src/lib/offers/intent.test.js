import test from "node:test";
import assert from "node:assert/strict";
import { parseIntent } from "./intent.js";
import { findActivities } from "./adapter.js";

const PUBLIC_QUERY =
  "I have 8 minutes. Reggae and tech videos only, no purchases.";

test("parses an explicit minute count that has no chip", () => {
  assert.equal(parseIntent(PUBLIC_QUERY).minutes, 8);
  assert.equal(parseIntent("give me 45 mins").minutes, 45);
  assert.equal(parseIntent("I have 0 minutes").minutes, null);
  assert.equal(parseIntent("I have 500 minutes").minutes, null);
  assert.equal(parseIntent("no time stated").minutes, null);
});

test("parses videos only, no surveys and no purchases from clear phrases", () => {
  const intent = parseIntent(PUBLIC_QUERY);
  assert.equal(intent.videosOnly, true);
  assert.equal(intent.noPurchase, true);

  assert.equal(parseIntent("videos only please").videosOnly, true);
  assert.equal(parseIntent("surveys are out").noSurveys, true);
  assert.equal(parseIntent("no surveys").noSurveys, true);
  assert.equal(parseIntent("no purchases").noPurchase, true);
  assert.equal(parseIntent("I don't want to spend").noPurchase, true);
  assert.equal(parseIntent("I don’t want to spend").noPurchase, true);
});

test("leaves unstated preferences as null so chips keep winning", () => {
  const intent = parseIntent("I like reggae and tech and have 15 minutes.");
  assert.equal(intent.minutes, 15);
  assert.equal(intent.videosOnly, null);
  assert.equal(intent.noSurveys, null);
  assert.equal(intent.noPurchase, null);
});

test("the public sentence ranks an 8m, videos-only, no-purchase plan at $0.13", () => {
  const intent = parseIntent(PUBLIC_QUERY);
  const results = findActivities({
    query: "reggae tech",
    minutes: intent.minutes ?? 15,
    videosOnly: intent.videosOnly ?? false,
    noPurchase: intent.noPurchase ?? true,
    noSurveys: intent.noSurveys ?? false,
    scenario: "standard",
    includeRelated: false,
  });

  assert.equal(results.minutes, 8);
  assert.equal(results.budgetSeconds, 480);
  assert.equal(results.totals.cents, 13);
  assert.equal(results.totals.seconds, 480);
  assert.deepEqual(
    results.planned.map((offer) => offer.id),
    ["reggae-video-roots", "tech-video-on-device-ai"],
  );
  assert.ok(results.planned.every((offer) => offer.purchase.required === false));
  assert.ok(results.planned.every((offer) => offer.type === "video"));
  assert.ok(results.planned.every((offer) => offer.durationSeconds <= 480));
});

test("no surveys removes survey offers from the feed", () => {
  const results = findActivities({
    query: "reggae",
    minutes: 30,
    noPurchase: true,
    noSurveys: true,
  });

  assert.ok(results.planned.every((offer) => offer.type !== "survey"));
  assert.ok(results.untimed.every((offer) => offer.type !== "survey"));
  assert.ok(results.hidden.survey >= 1);
});