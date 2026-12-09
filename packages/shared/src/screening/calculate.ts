export type RatioStatus = "pass" | "fail" | "insufficient_data";
export type DenominatorLabel = "market_cap" | "total_assets";

export type RatioInput = {
  nonPermissibleRevenue?: number | null;
  totalRevenue?: number | null;
  interestBearingDebt?: number | null;
  interestBearingSecurities?: number | null;
  denominator?: number | null;
  denominatorLabel?: DenominatorLabel | null;
};

export type Thresholds = { income: number; debt: number; securities: number };

export const AAOIFI_ALIGNED_THRESHOLDS: Thresholds = {
  income: 5,
  debt: 30,
  securities: 30,
};

export type RatioKey =
  | "non_permissible_income"
  | "interest_bearing_debt"
  | "interest_bearing_securities";

export type RatioResult = {
  key: RatioKey;
  label: string;
  unit: "percent";
  value: number | null;
  threshold: number | null;
  status: RatioStatus;
  passes?: boolean;
  formula: string;
  inputs: Record<string, number | string | null>;
  notes?: string;
};

const EPSILON = 1e-9;

const isNum = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

const round2 = (n: number) => Math.round(n * 100) / 100;

function insufficient(
  base: Omit<RatioResult, "value" | "status" | "passes" | "notes">,
  notes: string,
): RatioResult {
  return {
    ...base,
    value: null,
    status: "insufficient_data",
    passes: undefined,
    notes,
  };
}

function compute(args: {
  key: RatioKey;
  label: string;
  formula: string;
  numerator: unknown;
  denominator: unknown;
  threshold: unknown;
  inputs: RatioResult["inputs"];
  extraError?: string | null;
}): RatioResult {
  const {
    key,
    label,
    formula,
    numerator,
    denominator,
    threshold,
    inputs,
    extraError,
  } = args;
  const base = {
    key,
    label,
    unit: "percent" as const,
    threshold: isNum(threshold) ? threshold : null,
    formula,
    inputs,
  };

  if (!isNum(threshold) || threshold < 0)
    return insufficient(base, "Missing or invalid threshold.");
  if (extraError) return insufficient(base, extraError);
  if (!isNum(numerator) || !isNum(denominator))
    return insufficient(base, "Missing or non-numeric input.");
  if (numerator < 0) return insufficient(base, "Negative input.");
  if (denominator <= 0)
    return insufficient(base, "Denominator must be greater than zero.");
  if (key === "non_permissible_income" && numerator > denominator)
    return insufficient(base, "Non-permissible revenue exceeds total revenue.");

  const raw = (numerator / denominator) * 100;
  const passes = raw <= threshold + EPSILON;
  return {
    ...base,
    value: round2(raw),
    status: passes ? "pass" : "fail",
    passes,
  };
}

export function calculateAaoifiAlignedRatios(
  input: RatioInput,
  thresholds: Thresholds = AAOIFI_ALIGNED_THRESHOLDS,
): RatioResult[] {
  const label = input.denominatorLabel ?? null;
  const denomError = label
    ? null
    : "Denominator basis (market cap or total assets) must be specified.";
  const d = label ?? "denominator";

  return [
    compute({
      key: "non_permissible_income",
      label: "Non-permissible income",
      formula: "nonPermissibleRevenue / totalRevenue x 100",
      numerator: input.nonPermissibleRevenue,
      denominator: input.totalRevenue,
      threshold: thresholds.income,
      inputs: {
        nonPermissibleRevenue: input.nonPermissibleRevenue ?? null,
        totalRevenue: input.totalRevenue ?? null,
      },
    }),
    compute({
      key: "interest_bearing_debt",
      label: "Interest-bearing debt",
      formula: `interestBearingDebt / ${d} x 100`,
      numerator: input.interestBearingDebt,
      denominator: input.denominator,
      threshold: thresholds.debt,
      extraError: denomError,
      inputs: {
        interestBearingDebt: input.interestBearingDebt ?? null,
        denominator: input.denominator ?? null,
        denominatorLabel: label,
      },
    }),
    compute({
      key: "interest_bearing_securities",
      label: "Interest-bearing securities",
      formula: `interestBearingSecurities / ${d} x 100`,
      numerator: input.interestBearingSecurities,
      denominator: input.denominator,
      threshold: thresholds.securities,
      extraError: denomError,
      inputs: {
        interestBearingSecurities: input.interestBearingSecurities ?? null,
        denominator: input.denominator ?? null,
        denominatorLabel: label,
      },
    }),
  ];
}

export function deriveResult(
  ratios: RatioResult[],
): "screened_compliant" | "screened_non_compliant" | "insufficient_data" {
  if (ratios.some((r) => r.status === "insufficient_data"))
    return "insufficient_data";
  if (ratios.some((r) => r.status === "fail")) return "screened_non_compliant";
  return "screened_compliant";
}
