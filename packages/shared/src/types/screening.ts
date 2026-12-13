import type {
  AssetType,
  EntityStatus,
  RatioUnit,
  ReportStatus,
  ScreeningResult,
  SourceType,
} from "../constants";

// ---------- Sources ----------
export interface SourceReference {
  label: string;
  url: string;
  sourceType: SourceType;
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
  | "id"
  | "symbol"
  | "name"
  | "slug"
  | "assetType"
  | "exchange"
  | "countryCode"
  | "sector"
  | "industry"
  | "isin"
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
  segments?: {
    name?: string;
    treatment?: string;
    revenueSharePercent?: number;
  }[];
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

export interface RatioInput {
  totalRevenue: number;
  nonPermissibleRevenue: number;
  interestBearingDebt: number;
  interestBearingSecurities: number;
  denominator: number;
  denominatorLabel: string;
  insufficientDataReason?: string;
}

// ---------- Reports ----------
export interface ScreeningReport {
  id: string;
  publicId: string;
  version: number; // last published version; 0 = never published
  securityId: string;
  methodologyId: string;
  security: SecuritySummary;
  methodology: MethodologySummary;
  result: ScreeningResult | string;
  status: ReportStatus | string;
  summaryExplanation: string;
  dataPeriod: DataPeriod;
  businessActivity: BusinessActivityAssessment;
  financialRatios: FinancialRatioAssessment[];
  sources: SourceReference[];
  limitations: string[];
  editorialNotes?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | Date | null;
  publishedAt?: string | Date | null;
  expiresAt?: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  ratioInputs: RatioInput[] | unknown;
  resultOverrideReason: string | null;
}

export interface ScreeningReportVersion {
  id: string;
  reportId: string;
  version: number;
  snapshot: ScreeningReport;
  publishedBy: string;
  createdAt: string | Date;
}
