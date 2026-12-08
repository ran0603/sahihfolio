export const ENTITY_STATUSES = ["draft", "published", "archived"] as const;
export const REPORT_STATUSES = ["draft", "published", "archived"] as const;
export const RATIO_UNITS = ["percent", "ratio", "currency"] as const;
export const SCREENING_RESULTS = [
  "screened_compliant",
  "screened_non_compliant",
  "methodology_dependent",
  "insufficient_data",
  "under_review",
  "archived",
] as const;

export type EntityStatus = (typeof ENTITY_STATUSES)[number];
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export type RatioUnit = (typeof RATIO_UNITS)[number];
export type ScreeningResult = (typeof SCREENING_RESULTS)[number];
