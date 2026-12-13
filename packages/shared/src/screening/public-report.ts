import {
  RESULT_LABELS,
  STALE_AFTER_DAYS,
  PUBLIC_DISCLAIMER,
} from "../constants/screening";
import { RatioResult } from "../schemas";
import {
  BusinessActivityAssessment,
  MethodologySummary,
  ScreeningReport,
  SecuritySummary,
} from "../types";

export type PublicReport = {
  publicId: string;
  version: number;
  status: "draft" | "published" | "archived";
  summaryExplanation: string;
  security: SecuritySummary;
  methodology: MethodologySummary;
  result: keyof typeof RESULT_LABELS;
  resultLabel: string;
  resultTone: "pos" | "warn" | "neutral" | "sand" | "mist";
  dataPeriod: { label: string; startDate?: string; endDate?: string };
  businessActivity: BusinessActivityAssessment;
  financialRatios: RatioResult[];
  sources: {
    label: string;
    url: string;
    sourceType: string;
    retrievedAt: string | Date;
    confidence?: string;
  }[];
  editorialNotes?: string;
  limitations: string[];
  reviewedBy?: string;
  reviewedAt?: string | Date;
  isStale: boolean;
  disclaimer: string;
};

const iso = (d?: Date | string | null) =>
  d ? new Date(d).toISOString() : undefined;

export function toPublicReport(
  report: Partial<ScreeningReport>,
  security: SecuritySummary,
  methodology: MethodologySummary,
  now = new Date(),
): PublicReport {
  const meta =
    RESULT_LABELS[report.result as keyof typeof RESULT_LABELS] ??
    RESULT_LABELS.under_review;
  const reviewedAt = iso(report.reviewedAt);
  const ageDays = reviewedAt
    ? (now.getTime() - new Date(reviewedAt).getTime()) / 86_400_000
    : Infinity;

  return {
    publicId: report.publicId!,
    version: report.version!,
    status: report.status! as "draft" | "published" | "archived",
    summaryExplanation: report.summaryExplanation!,
    security: security,
    methodology: methodology,
    result: report.result! as keyof typeof RESULT_LABELS,
    resultLabel: meta.label,
    resultTone: meta.tone,
    dataPeriod: {
      label: report.dataPeriod?.label!,
      startDate: iso(report.dataPeriod?.startDate),
      endDate: iso(report.dataPeriod?.endDate),
    },
    businessActivity: report.businessActivity!,
    financialRatios: report.financialRatios!,
    sources: (report.sources ?? []).map((s: any) => ({
      ...s,
      retrievedAt: iso(s.retrievedAt)!,
    })),
    editorialNotes: report.editorialNotes ?? undefined,
    limitations: report.limitations ?? [],
    reviewedBy: report.reviewedBy ?? undefined,
    reviewedAt,
    isStale: ageDays > STALE_AFTER_DAYS,
    disclaimer: PUBLIC_DISCLAIMER,
  };
}
