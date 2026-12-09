import { z } from "zod";
import {
  SCREENING_RESULTS,
  REPORT_STATUSES,
  ENTITY_STATUSES,
  RATIO_UNITS,
} from "../constants/screening";
import { sourceSchema } from "./source";
import { ASSET_TYPES } from "../constants/providers";

const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

// ---------- Search ----------
export const screeningQuerySchema = z.object({
  q: z.string().min(1).max(50),
  methodology: slug.optional(), // methodology slug
});
export type ScreeningQueryInput = z.infer<typeof screeningQuerySchema>;

// ---------- Securities ----------
export const createSecuritySchema = z.object({
  symbol: z.string().trim().min(1).max(15).toUpperCase(),
  name: z.string().trim().min(1).max(200),
  slug,
  assetType: z.enum(ASSET_TYPES).default("stocks"),
  exchange: z.string().trim().min(1).max(50),
  countryCode: z.string().length(2).toUpperCase(),
  sector: z.string().trim().max(100).optional(),
  industry: z.string().trim().max(100).optional(),
  isin: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().length(12).toUpperCase().optional(),
  ),
  status: z.enum(ENTITY_STATUSES).default("draft"),
});
export const updateSecuritySchema = createSecuritySchema.partial();
export type CreateSecurityInput = z.infer<typeof createSecuritySchema>;

// ---------- Methodologies ----------
export const thresholdSchema = z.object({
  key: z.string().regex(/^[a-z_]+$/),
  label: z.string().trim().min(2).max(120),
  max: z.number().positive(),
  unit: z.enum(["percent", "ratio"]),
  denominator: z.string().trim().max(120).optional(),
});
export type Threshold = z.infer<typeof thresholdSchema>;

export const createMethodologySchema = z.object({
  slug,
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(10),
  businessActivityRules: z.string().trim().min(1),
  financialRatioRules: z.string().trim().min(1),
  thresholds: z.array(thresholdSchema).min(1),
  sourceUrl: z.string().url().startsWith("https://", "Use an https source URL"),
  lastReviewedAt: z.coerce
    .date()
    .max(new Date(), "Review date cannot be in the future"),
  status: z.enum(ENTITY_STATUSES).default("draft"),
});
export const updateMethodologySchema = createMethodologySchema.partial();
export type CreateMethodologyInput = z.infer<typeof createMethodologySchema>;

// ---------- Report building blocks ----------
export const dataPeriodSchema = z
  .object({
    label: z.string().min(1).max(100),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine((d) => !d.startDate || !d.endDate || d.startDate <= d.endDate, {
    message: "Start date must be on or before end date",
    path: ["endDate"],
  });

export const businessActivitySchema = z.object({
  summary: z.string().min(1),
  nonPermissibleActivities: z.array(z.string().min(1)).default([]),
  nonPermissibleRevenuePercent: z.number().min(0).max(100).optional(),
  calculationBasis: z.string().optional(),
  notes: z.string().optional(),
});

export const financialRatioSchema = z
  .object({
    key: z.string().min(1),
    label: z.string().min(1),
    value: z.number().optional(),
    threshold: z.number().optional(),
    unit: z.enum(RATIO_UNITS),
    passes: z.boolean().optional(),
    formula: z.string().optional(),
    inputs: z.record(z.union([z.number(), z.string()])).optional(),
    notes: z.string().optional(),
  })
  .refine((r) => r.passes === undefined || r.threshold !== undefined, {
    message: "A pass/fail result requires a recorded threshold",
    path: ["threshold"],
  });

// ---------- Reports ----------
export const createScreeningReportSchema = z
  .object({
    publicId: slug.max(80),
    securityId: z.string().uuid(),
    methodologyId: z.string().uuid(),
    result: z.enum(SCREENING_RESULTS),
    status: z.enum(REPORT_STATUSES).default("draft"),
    summaryExplanation: z.string().min(10),
    dataPeriod: dataPeriodSchema,
    businessActivity: businessActivitySchema,
    financialRatios: z.array(financialRatioSchema).default([]),
    sources: z.array(sourceSchema).default([]),
    limitations: z.array(z.string().min(1)).default([]),
    editorialNotes: z.string().optional(),
    reviewedBy: z.string().trim().min(1).max(100).optional(),
    reviewedAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
  })
  .superRefine((r, ctx) => {
    if (r.status !== "published") return;
    if (!r.reviewedBy)
      ctx.addIssue({
        code: "custom",
        path: ["reviewedBy"],
        message: "Reviewer required to publish",
      });
    if (!r.reviewedAt)
      ctx.addIssue({
        code: "custom",
        path: ["reviewedAt"],
        message: "Review date required to publish",
      });
    if (r.sources.length === 0)
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: "At least one source required to publish",
      });
    if (r.limitations.length === 0)
      ctx.addIssue({
        code: "custom",
        path: ["limitations"],
        message: "Limitations required to publish",
      });
  });

// .partial() isn't available on refined schemas in some Zod versions, so build update from a base if needed.
export type CreateScreeningReportInput = z.infer<
  typeof createScreeningReportSchema
>;
