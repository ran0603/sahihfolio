import { z } from "zod";
import { SOURCE_TYPES } from "../constants";

export const sourceTypeSchema = z.enum(SOURCE_TYPES);

export const confidenceLevelSchema = z.enum(["high", "medium", "low"]);

export const sourceSchema = z.object({
  id: z.string().uuid(),
  label: z.string().trim().min(1),
  url: z.string().url().startsWith("https://"),
  sourceType: sourceTypeSchema,
  retrievedAt: z.coerce
    .date()
    .max(new Date(), "Retrieved date cannot be in the future"),
  confidence: confidenceLevelSchema.default("medium").optional(),
});

export const sourcesSchema = z.array(sourceSchema);

export const providerReviewSchema = z.object({
  reviewedBy: z.string().uuid(),
  reviewedAt: z.coerce.date(),
  confidence: z.enum(["high", "medium", "low"]),
});

export type SourceInput = z.infer<typeof sourceSchema>;
