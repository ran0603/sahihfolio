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
export const DEFAULT_LIMITATIONS: string[] = [
  "This report is based on the stated data period only.",
  "Screening methodologies differ, and results can vary between them.",
  "Corporate actions, acquisitions and new disclosures can change results.",
  "A screening result is informational research, not a personal religious ruling.",
  "Verify the latest provider or scholarly guidance before acting.",
];
export const RESULT_LABELS = {
  screened_compliant: { label: "Meets selected criteria", tone: "pos" },
  screened_non_compliant: {
    label: "Does not meet selected criteria",
    tone: "warn",
  },
  methodology_dependent: { label: "Varies by methodology", tone: "sand" },
  insufficient_data: { label: "Insufficient verified data", tone: "neutral" },
  under_review: { label: "Under review", tone: "warn" },
  archived: { label: "Archived", tone: "neutral" },
} as const;

export const STALE_AFTER_DAYS = 90;
export const PUBLIC_DISCLAIMER =
  "Informational Shariah-screening research. Not a religious ruling or personalized advice.";

export type EntityStatus = (typeof ENTITY_STATUSES)[number];
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export type RatioUnit = (typeof RATIO_UNITS)[number];
export type ScreeningResult = (typeof SCREENING_RESULTS)[number];
