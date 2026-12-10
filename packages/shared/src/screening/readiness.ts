import type { ZodTypeAny } from "zod";
import {
  dataPeriodSchema,
  businessActivitySchema,
  ratioInputsSchema,
  sourcesSchema,
  reviewSchema,
} from "../schemas";
import {
  calculateRatios,
  type Threshold,
  type RatioResult,
} from "../schemas/screening";
import { Source } from "../constants";

export type ReportStep =
  "period" | "activity" | "ratios" | "sources" | "review";
export type ReadinessIssue = {
  step: ReportStep;
  field: string;
  message: string;
};

export type ReportForReadiness = {
  dataPeriod: unknown;
  businessActivity: unknown;
  ratioInputs: unknown;
  financialRatios: RatioResult[];
  result: string;
  resultOverrideReason?: string | null;
  sources: Source[];
  reviewedBy?: string | null;
  reviewedAt?: Date | string | null;
};

function collect(
  step: ReportStep,
  schema: ZodTypeAny,
  value: unknown,
  out: ReadinessIssue[],
) {
  const r = schema.safeParse(value);
  if (r.success) return;
  for (const i of r.error.issues) {
    out.push({ step, field: i.path.join(".") || step, message: i.message });
  }
}

export function checkPublishReadiness(
  report: ReportForReadiness,
  thresholds: Threshold[],
) {
  const issues: ReadinessIssue[] = [];

  collect("period", dataPeriodSchema, report.dataPeriod, issues);
  collect("activity", businessActivitySchema, report.businessActivity, issues);
  collect(
    "sources",
    sourcesSchema.min(1, "Add at least one source."),
    report.sources,
    issues,
  );
  collect(
    "review",
    reviewSchema,
    { reviewedBy: report.reviewedBy, reviewedAt: report.reviewedAt },
    issues,
  );

  let proposed: ReturnType<typeof calculateRatios> | null = null;
  let stale = false;

  const inputs = ratioInputsSchema.safeParse(report.ratioInputs);
  if (!inputs.success) {
    issues.push({
      step: "ratios",
      field: "ratioInputs",
      message: "Enter financial inputs and calculate ratios.",
    });
  } else {
    proposed = calculateRatios(inputs.data, thresholds);
    stale =
      JSON.stringify(proposed.results) !==
      JSON.stringify(report.financialRatios);
    if (stale) {
      issues.push({
        step: "ratios",
        field: "financialRatios",
        message: "Ratios are out of date. Recalculate before publishing.",
      });
    }
    for (const p of proposed.problems)
      issues.push({ step: "ratios", field: "ratioInputs", message: p });
    for (const r of proposed.results) {
      if (!(r.threshold && r.threshold > 0))
        issues.push({
          step: "ratios",
          field: r.key,
          message: `${r.label} has no recorded threshold.`,
        });
    }
    if (
      report.result !== proposed.result &&
      !report.resultOverrideReason?.trim()
    ) {
      issues.push({
        step: "ratios",
        field: "result",
        message:
          "Result differs from the calculated result. Document the override reason.",
      });
    }
    if (report.result === "under_review" || report.result === "archived") {
      issues.push({
        step: "review",
        field: "result",
        message: "Set a final result before publishing.",
      });
    }
  }

  return { ready: issues.length === 0, issues, proposed, stale };
}
