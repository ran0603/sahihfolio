import { z } from "zod";

export const CORRECTION_CATEGORIES = [
  "inaccurate",
  "undisclosed",
  "other",
] as const;
export type CorrectionCategory = (typeof CORRECTION_CATEGORIES)[number];

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 1000;

export const correctionSchema = z.object({
  category: z.enum(CORRECTION_CATEGORIES),
  message: z
    .string()
    .trim()
    .min(
      MESSAGE_MIN,
      `Tell us what you'd like us to look at, in at least ${MESSAGE_MIN} characters.`,
    )
    .max(MESSAGE_MAX),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  pageUrl: z.string().max(500).optional(),
  website: z.string().max(0).optional(), // honeypot, must stay empty
});

export type CorrectionInput = z.infer<typeof correctionSchema>;
