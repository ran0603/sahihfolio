import { describe, it, expect } from "vitest";
import {
  checkPublishReadiness,
  ReportForReadiness,
} from "../screening/readiness";
import { calculateRatios } from "../schemas";

const thresholds = [
  {
    key: "non_permissible_income",
    label: "NPI",
    max: 5,
    unit: "percent" as const,
  },
  {
    key: "interest_bearing_debt",
    label: "Debt",
    max: 30,
    unit: "percent" as const,
  },
  {
    key: "interest_bearing_securities",
    label: "Sec",
    max: 30,
    unit: "percent" as const,
  },
];
const ratioInputs = {
  totalRevenue: 1000,
  nonPermissibleRevenue: 18,
  interestBearingDebt: 124,
  interestBearingSecurities: 31,
  denominator: 1000,
  denominatorLabel: "Total assets",
};
const calc = calculateRatios(ratioInputs, thresholds);

const complete: ReportForReadiness = {
  dataPeriod: { label: "FY2025 annual report" },
  businessActivity: {
    summary: "Consumer electronics and digital services business.",
  },
  ratioInputs,
  financialRatios: calc.results,
  result: calc.result,
  sources: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      label: "FY2025 10-K",
      url: "https://example.com/f",
      sourceType: "official",
      retrievedAt: new Date("2026-09-12"),
      confidence: "high",
    },
  ],
  reviewedBy: "Razan",
  reviewedAt: "2026-10-01",
};

describe("checkPublishReadiness", () => {
  it("is ready when everything is complete", () => {
    const r = checkPublishReadiness(complete, thresholds);
    expect(r.issues).toEqual([]);
    expect(r.ready).toBe(true);
  });
  it("blocks when reviewer or review date is missing", () => {
    const r = checkPublishReadiness(
      { ...complete, reviewedBy: null, reviewedAt: null },
      thresholds,
    );
    expect(r.ready).toBe(false);
    expect(r.issues.some((i) => i.step === "review")).toBe(true);
  });
  it("blocks when there are no sources", () => {
    expect(
      checkPublishReadiness({ ...complete, sources: [] }, thresholds).ready,
    ).toBe(false);
  });
  it("blocks a source without a retrieved date", () => {
    const bad = [
      { ...complete.sources[0], retrievedAt: "" as unknown as Date },
    ];
    expect(
      checkPublishReadiness({ ...complete, sources: bad }, thresholds).ready,
    ).toBe(false);
  });
  it("flags stale ratios", () => {
    const r = checkPublishReadiness(
      { ...complete, financialRatios: [] },
      thresholds,
    );
    expect(r.stale).toBe(true);
    expect(r.ready).toBe(false);
  });
  it("requires an override reason when result differs from calculation", () => {
    const r = checkPublishReadiness(
      { ...complete, result: "screened_non_compliant" },
      thresholds,
    );
    expect(r.ready).toBe(false);
    const ok = checkPublishReadiness(
      {
        ...complete,
        result: "screened_non_compliant",
        resultOverrideReason: "Reviewer judgement documented in note 4.",
      },
      thresholds,
    );
    expect(ok.ready).toBe(true);
  });
});
