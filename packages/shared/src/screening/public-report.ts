import {
  RESULT_LABELS,
  STALE_AFTER_DAYS,
  PUBLIC_DISCLAIMER,
} from "../constants/screening";
import { RatioResult } from "../schemas";

export type PublicReport = {
  publicId: string;
  version: number;
  status: "draft" | "published" | "archived";
  security: {
    symbol: string;
    name: string;
    exchange: string;
    assetType: string;
    countryCode: string;
  };
  methodology: { name: string; sourceUrl: string };
  result: keyof typeof RESULT_LABELS;
  resultLabel: string;
  resultTone: string;
  dataPeriod: { label?: string; startDate?: string; endDate?: string };
  businessActivity: {
    summary?: string;
    nonPermissibleActivities?: string[];
    nonPermissibleRevenuePercent?: number;
    calculationBasis?: string;
    notes?: string;
  };
  financialRatios: RatioResult[];
  sources: {
    label: string;
    url: string;
    sourceType: string;
    retrievedAt: string;
    confidence?: string;
  }[];
  editorialNotes?: string;
  limitations: string[];
  reviewedBy?: string;
  reviewedAt?: string;
  isStale: boolean;
  disclaimer: string;
};

const iso = (d?: Date | string | null) =>
  d ? new Date(d).toISOString() : undefined;

export function toPublicReport(
  report: any,
  security: any,
  methodology: any,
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
    publicId: report.publicId,
    version: report.version,
    status: report.status,
    security: {
      symbol: security.symbol,
      name: security.name,
      exchange: security.exchange,
      assetType: security.assetType,
      countryCode: security.countryCode,
    },
    methodology: { name: methodology.name, sourceUrl: methodology.sourceUrl },
    result: report.result,
    resultLabel: meta.label,
    resultTone: meta.tone,
    dataPeriod: {
      label: report.dataPeriod?.label,
      startDate: iso(report.dataPeriod?.startDate),
      endDate: iso(report.dataPeriod?.endDate),
    },
    businessActivity: report.businessActivity ?? {},
    financialRatios: report.financialRatios ?? [],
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
