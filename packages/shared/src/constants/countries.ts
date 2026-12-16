export interface SupportedCountry {
  code: string;
  name: string;
  currency: string;
  region: string;
}

export const REGULATORY_NOTE_CATEGORIES = [
  "licensing",
  "investor_protection",
  "tax",
  "reporting",
  "cross_border",
  "other",
] as const;
