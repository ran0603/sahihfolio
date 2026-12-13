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
  summary: z.string().trim().min(1),
  nonPermissibleActivities: z.array(z.string().trim().min(1)).default([]),
  nonPermissibleRevenuePercent: z.number().min(0).max(100).optional(),
  calculationBasis: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  segments: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        treatment: z.string().trim().min(1).max(100),
        revenueSharePercent: z.number().min(0).max(100).optional(),
      }),
    )
    .optional(),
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
export type RatioResult = z.infer<typeof financialRatioSchema>;

export const ratioInputsSchema = z.object({
  totalRevenue: z.number(),
  nonPermissibleRevenue: z.number(),
  interestBearingDebt: z.number(),
  interestBearingSecurities: z.number(),
  denominator: z.number(),
  denominatorLabel: z.string().trim().min(2), // e.g. "Market cap (trailing 36-mo avg)"
  insufficientDataReason: z.string().trim().optional(),
});

export const createReportDraftSchema = z.object({
  securityId: z.string().uuid(),
  methodologyId: z.string().uuid(),
});

const pct = (n: number, d: number) => Math.round((n / d) * 10000) / 100;

export function calculateRatios(
  i: z.infer<typeof ratioInputsSchema>,
  thresholds: Threshold[],
) {
  const problems: string[] = [];
  if (!(i.totalRevenue > 0))
    problems.push("Total revenue must be greater than zero.");
  if (i.nonPermissibleRevenue < 0 || i.nonPermissibleRevenue > i.totalRevenue)
    problems.push(
      "Non-permissible revenue must be between 0 and total revenue.",
    );
  if (!(i.denominator > 0))
    problems.push("Denominator must be greater than zero.");
  if (i.interestBearingDebt < 0 || i.interestBearingSecurities < 0)
    problems.push("Debt and securities cannot be negative.");

  const results: RatioResult[] = thresholds.map((t) => {
    let value: number | undefined;
    let formula = "";
    let inputs: Record<string, number | string> = {};
    const revOk =
      i.totalRevenue > 0 &&
      i.nonPermissibleRevenue >= 0 &&
      i.nonPermissibleRevenue <= i.totalRevenue;
    const denOk = i.denominator > 0;

    if (t.key === "non_permissible_income") {
      formula = "non-permissible revenue ÷ total revenue × 100";
      inputs = {
        nonPermissibleRevenue: i.nonPermissibleRevenue,
        totalRevenue: i.totalRevenue,
      };
      if (revOk) value = pct(i.nonPermissibleRevenue, i.totalRevenue);
    } else if (t.key === "interest_bearing_debt") {
      formula = `interest-bearing debt ÷ ${i.denominatorLabel} × 100`;
      inputs = {
        interestBearingDebt: i.interestBearingDebt,
        denominator: i.denominator,
      };
      if (denOk && i.interestBearingDebt >= 0)
        value = pct(i.interestBearingDebt, i.denominator);
    } else if (t.key === "interest_bearing_securities") {
      formula = `interest-bearing securities ÷ ${i.denominatorLabel} × 100`;
      inputs = {
        interestBearingSecurities: i.interestBearingSecurities,
        denominator: i.denominator,
      };
      if (denOk && i.interestBearingSecurities >= 0)
        value = pct(i.interestBearingSecurities, i.denominator);
    }
    return {
      key: t.key,
      label: t.label,
      unit: t.unit,
      value,
      threshold: t.max,
      formula,
      inputs,
      passes: value === undefined ? undefined : value <= t.max,
    };
  });

  const result:
    "insufficient_data" | "screened_compliant" | "screened_non_compliant" =
    problems.length || results.some((r) => r.passes === undefined)
      ? "insufficient_data"
      : results.every((r) => r.passes)
        ? "screened_compliant"
        : "screened_non_compliant";

  return { results, result, problems };
}

// ---------- Review and override ----------
export const reviewSchema = z.object({
  reviewedBy: z.string().trim().min(2, "Reviewer is required").max(120),
  reviewedAt: z.coerce
    .date()
    .refine((d) => d <= new Date(), "Review date cannot be in the future"),
});

export const resultOverrideSchema = z.object({
  result: z.enum([
    "screened_compliant",
    "screened_non_compliant",
    "methodology_dependent",
    "insufficient_data",
  ]),
  reason: z
    .string()
    .trim()
    .min(20, "Document the reason for overriding (min 20 characters)")
    .max(1000),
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
