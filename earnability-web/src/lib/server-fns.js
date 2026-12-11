import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  ALLOWED_INTERESTS,
  MINUTES_MAX,
  MINUTES_MIN,
} from "@/lib/oasis/contract";
import { rankOffers } from "@/lib/oasis/oasis.server";

// Public on purpose: the demo preview is open to logged-out visitors. The
// input is bounded to the allowlist and the handler is throttled server-side.
const OasisRequestSchema = z.object({
  requestId: z
    .string()
    .min(8)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/),
  interests: z.array(z.enum(ALLOWED_INTERESTS)).max(8),
  minutes: z.number().int().min(MINUTES_MIN).max(MINUTES_MAX),
  videosOnly: z.boolean(),
  noPurchase: z.boolean(),
  noSurveys: z.boolean().default(false),
  scenario: z.string().min(1).max(40),
  includeRelated: z.boolean(),
});

export const recommendWithOasis = createServerFn({ method: "POST" })
  .validator(OasisRequestSchema)
  .handler(({ data, context }) =>
    rankOffers({ input: data, getBase44: context.getBase44 }),
  );