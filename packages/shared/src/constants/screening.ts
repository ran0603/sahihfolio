// constants/screening.ts
export const SCREENING_RESULTS = [
  "screened_compliant",
  "screened_non_compliant",
  "methodology_dependent",
  "insufficient_data",
  "under_review",
  "archived",
] as const;

export const REPORT_STATUSES = ["draft", "published", "archived"] as const;
export const ASSET_TYPES = ["stock", "etf", "reit", "sukuk"] as const;
export const ENTITY_STATUSES = ["draft", "published", "archived"] as const; // securities & methodologies
export const RATIO_UNITS = ["percent", "ratio", "currency"] as const;