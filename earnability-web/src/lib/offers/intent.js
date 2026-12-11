/**
 * Rule-based intent parsing for the Discover sentence.
 *
 * Only clear, explicit phrases are recognised — a minute count, "videos only",
 * "no surveys", and "no purchases" / "don't want to spend". Anything the
 * visitor did not state comes back as `null`, so an existing (possibly manual)
 * chip choice keeps winning.
 */

const MINUTE_PATTERN = /(\d{1,3})\s*(?:minutes?|mins?|m)\b/i;
const VIDEOS_ONLY_PATTERN = /\b(?:videos?\s+only|only\s+videos?)\b/i;
const NO_SURVEYS_PATTERN =
  /\b(?:no\s+surveys?|without\s+surveys?|surveys?\s+(?:are\s+)?(?:out|excluded))\b/i;
const NO_PURCHASE_PATTERN =
  /\b(?:no\s+purchases?|without\s+(?:a\s+|any\s+)?purchases?|(?:don'?t|do\s+not)\s+want\s+to\s+spend|nothing\s+to\s+spend|no\s+spend)\b/i;

export const INTENT_MINUTES_RANGE = { min: 1, max: 120 };

/**
 * @returns {{minutes: number|null, videosOnly: true|null, noSurveys: true|null, noPurchase: true|null}}
 */
export function parseIntent(query = "") {
  const text = String(query ?? "").replace(/[’‘]/g, "'");

  const minuteMatch = text.match(MINUTE_PATTERN);
  const minuteValue = minuteMatch ? Number(minuteMatch[1]) : null;
  const minutes =
    Number.isInteger(minuteValue) &&
    minuteValue >= INTENT_MINUTES_RANGE.min &&
    minuteValue <= INTENT_MINUTES_RANGE.max
      ? minuteValue
      : null;

  return {
    minutes,
    videosOnly: VIDEOS_ONLY_PATTERN.test(text) ? true : null,
    noSurveys: NO_SURVEYS_PATTERN.test(text) ? true : null,
    noPurchase: NO_PURCHASE_PATTERN.test(text) ? true : null,
  };
}