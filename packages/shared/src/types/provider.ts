import { Source } from "../constants";
import type { ProviderType, AssetType, FeeKinds } from "../constants/providers";

export interface ProviderFees {
  kind: FeeKinds;
  label: string;
  value: string;
  currency?: string;
  frequency: "per_trade" | "per_year" | "per_month" | "one_time" | "variable";
  conditions?: string;
  source: Source;
}

export interface Market {
  code: string;
  name: string;
  access: "direct" | "indirect" | "unavailable";
  notes?: string;
  source?: Source;
}

export interface HalalScreeningInfo {
  supported: boolean;
  methodology?: string;
  notes?: string;
  source?: Source;
  sourceUrl?: string;
}

export interface AccountRequirements {
  requirement: string;
  category:
    | "identity"
    | "residency"
    | "tax"
    | "banking"
    | "brokerage"
    | "minimum_deposit"
    | "documentation"
    | "other";
  mandatory: boolean;
  notes?: string;
  source: Source;
}

export interface Provider {
  id: string;
  name: string;
  slug: string;
  type: ProviderType;
  countries: string[];
  markets: Market[];
  assetTypes: {
    notes?: string;
    source?: Source;
    supported: boolean;
    type: AssetType;
  }[];
  halalScreening: HalalScreeningInfo;
  fees: ProviderFees[];
  minimumInvestment?: string | null;
  accountRequirements: AccountRequirements[];
  pros: string[];
  cons: string[];
  websiteUrl?: string | null;
  disclosureUrl: string;
  isAffiliated: boolean;
  lastReviewedAt: string | Date;
  status: string; // "draft" | "published" | "archived";
  reviewStatus: string;
  reviewWindowDays?: number | null;
  reviewedAt?: Date | null;
  reviewedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
