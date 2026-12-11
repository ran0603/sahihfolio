import { describe, it, expect } from "vitest";
import { toPublicReport } from "../screening/public-report";

const sec = {
  symbol: "AAPL",
  name: "Apple Inc.",
  exchange: "NASDAQ",
  assetType: "stock",
  countryCode: "US",
};
const meth = { name: "AAOIFI-aligned", sourceUrl: "https://example.com/m" };
const base = {
  publicId: "aapl-aaoifi-abc123",
  version: 1,
  status: "draft",
  result: "screened_compliant",
  dataPeriod: { label: "FY2025" },
  businessActivity: {},
  financialRatios: [],
  sources: [],
  limitations: ["x"],
  reviewedBy: "Razan",
  reviewedAt: new Date("2026-10-01"),
};

describe("toPublicReport", () => {
  it("maps the result to a label and tone", () => {
    const r = toPublicReport(base as any, sec as any, meth as any);
    expect(r.resultLabel).toBe("Meets selected criteria");
    expect(r.resultTone).toBe("pos");
  });
  it("tolerates an incomplete draft", () => {
    const r = toPublicReport(
      {
        ...base,
        businessActivity: undefined,
        sources: undefined,
        reviewedAt: null,
      } as any,
      sec as any,
      meth as any,
    );
    expect(r.sources).toEqual([]);
    expect(r.isStale).toBe(true);
  });
  it("flags reports older than 90 days", () => {
    const now = new Date("2027-01-15");
    expect(
      toPublicReport(base as any, sec as any, meth as any, now).isStale,
    ).toBe(true);
    expect(
      toPublicReport(
        base as any,
        sec as any,
        meth as any,
        new Date("2026-11-15"),
      ).isStale,
    ).toBe(false);
  });
  it("does not leak internal fields", () => {
    const r = toPublicReport(
      {
        ...base,
        resultOverrideReason: "internal",
        ratioInputs: { a: 1 },
      } as any,
      sec as any,
      meth as any,
    ) as any;
    expect(r.resultOverrideReason).toBeUndefined();
    expect(r.ratioInputs).toBeUndefined();
  });
});
