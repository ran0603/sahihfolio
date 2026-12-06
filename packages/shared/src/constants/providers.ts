export const FEE_KINDS = [
  "trading",
  "management",
  "platform",
  "fx",
  "custody",
  "withdrawal",
  "deposit",
  "inactivity",
  "trustee",
  "administration",
  "sales",
  "performance",
  "switching",
  "transfer",
  "other",
] as const;

export type FeeKinds = (typeof FEE_KINDS)[number];

export const PROVIDER_TYPES = [
  "broker",
  "robo_advisor",
  "managed_portfolio",
  "etf_provider",
] as const;

export type ProviderType = (typeof PROVIDER_TYPES)[number];

export const ASSET_TYPES = [
  "managed_portfolio",
  "other",
  "stocks",
  "etfs",
  "gold",
  "mutual_funds",
  "real_estate",
  "sukuk",
  "crypto",
  "reits",
] as const;

export type AssetType = (typeof ASSET_TYPES)[number];

export const INVESTOR_TYPES = [
  "beginner",
  "self_directed",
  "long_term_saver",
] as const;

export type InvestorType = (typeof INVESTOR_TYPES)[number];
