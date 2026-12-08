import type {
  AssetType,
  EntityStatus,
  RatioUnit,
  ReportStatus,
  ScreeningResult,
} from "../constants";

// ---------- Sources ----------
export interface SourceReference {
  label: string;
  url: string;
  sourceType:
    "annual_report" | "regulatory_filing" | "scholarly_fatwa" | "data_vendor";
  retrievedAt: string | Date;
}

// ---------- Securities ----------
export interface Security {
  id: string;
  symbol: string;
  name: string;
  slug: string;
  assetType: AssetType;
  exchange: string;
  countryCode: string;
  sector?: string;
  industry?: string;
  isin?: string;
  status: EntityStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export type SecuritySummary = Pick<
  Security,
  "id" | "symbol" | "name" | "slug" | "assetType" | "exchange" | "countryCode"
>;

// ---------- Methodologies ----------
export interface Methodology {
  id: string;
  slug: string;
  name: string;
  description: string;
  businessActivityRules: string;
  financialRatioRules: string;
  thresholds: Record<string, number>;
  sourceUrl: string;
  lastReviewedAt: string | Date;
  status: EntityStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export type MethodologySummary = Pick<
  Methodology,
  "id" | "slug" | "name" | "sourceUrl"
>;

// ---------- Report sections ----------
export interface DataPeriod {
  label: string;
  startDate?: string | Date;
  endDate?: string | Date;
}

export interface BusinessActivityAssessment {
  summary: string;
  nonPermissibleActivities: string[];
  nonPermissibleRevenuePercent?: number; // 0-100, e.g. 1.8
  calculationBasis?: string;
  notes?: string;
}

export interface FinancialRatioAssessment {
  key: string;
  label: string;
  value?: number;
  threshold?: number;
  unit: RatioUnit;
  passes?: boolean;
  formula?: string;
  inputs?: Record<string, number | string>;
  notes?: string;
}

// ---------- Reports ----------
export interface ScreeningReport {
  id: string;
  publicId: string;
  version: number; // last published version; 0 = never published
  security: SecuritySummary;
  methodology: MethodologySummary;
  result: ScreeningResult;
  status: ReportStatus;
  summaryExplanation: string;
  dataPeriod: DataPeriod;
  businessActivity: BusinessActivityAssessment;
  financialRatios: FinancialRatioAssessment[];
  sources: SourceReference[];
  limitations: string[];
  editorialNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string | Date;
  publishedAt?: string | Date;
  expiresAt?: string | Date;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ScreeningReportVersion {
  id: string;
  reportId: string;
  version: number;
  snapshot: ScreeningReport;
  publishedBy: string;
  createdAt: string | Date;
}
