import { describe, it, expect } from "vitest";
import {
  calculateAaoifiAlignedRatios as calc,
  deriveResult,
} from "../screening/calculate";

const ok = {
  nonPermissibleRevenue: 1.8,
  totalRevenue: 100,
  interestBearingDebt: 12.4,
  interestBearingSecurities: 3.1,
  denominator: 100,
  denominatorLabel: "total_assets" as const,
};

describe("pass", () => {
  it("all three ratios pass", () => {
    const r = calc(ok);
    expect(r.map((x) => x.status)).toEqual(["pass", "pass", "pass"]);
    expect(r[0].value).toBe(1.8);
    expect(deriveResult(r)).toBe("screened_compliant");
  });
  it("zero numerator is a valid 0% pass", () => {
    const r = calc({ ...ok, interestBearingDebt: 0 })[1];
    expect(r.status).toBe("pass");
    expect(r.value).toBe(0);
  });
});

describe("fail", () => {
  it("debt above threshold fails", () => {
    const r = calc({ ...ok, interestBearingDebt: 31 });
    expect(r[1].status).toBe("fail");
    expect(r[1].passes).toBe(false);
    expect(deriveResult(r)).toBe("screened_non_compliant");
  });
});

describe("boundary", () => {
  it("exactly 5% income passes", () =>
    expect(calc({ ...ok, nonPermissibleRevenue: 5 })[0].status).toBe("pass"));
  it("5.01% income fails", () =>
    expect(calc({ ...ok, nonPermissibleRevenue: 5.01 })[0].status).toBe(
      "fail",
    ));
  it("5.004% fails (rounding must not create a pass)", () =>
    expect(calc({ ...ok, nonPermissibleRevenue: 5.004 })[0].status).toBe(
      "fail",
    ));
  it("exactly 30% debt and securities pass", () => {
    const r = calc({
      ...ok,
      interestBearingDebt: 30,
      interestBearingSecurities: 30,
    });
    expect(r[1].status).toBe("pass");
    expect(r[2].status).toBe("pass");
  });
});

describe("insufficient data", () => {
  it("missing input", () =>
    expect(calc({ ...ok, interestBearingDebt: undefined })[1].status).toBe(
      "insufficient_data",
    ));
  it("zero revenue", () => {
    const r = calc({ ...ok, totalRevenue: 0 })[0];
    expect(r.status).toBe("insufficient_data");
    expect(r.value).toBeNull();
    expect(r.passes).toBeUndefined();
  });
  it("NaN, Infinity and negative inputs", () => {
    expect(calc({ ...ok, denominator: NaN })[1].status).toBe(
      "insufficient_data",
    );
    expect(calc({ ...ok, denominator: Infinity })[1].status).toBe(
      "insufficient_data",
    );
    expect(calc({ ...ok, denominator: -5 })[2].status).toBe(
      "insufficient_data",
    );
    expect(calc({ ...ok, interestBearingSecurities: -1 })[2].status).toBe(
      "insufficient_data",
    );
  });
  it("non-permissible revenue above total revenue", () =>
    expect(calc({ ...ok, nonPermissibleRevenue: 150 })[0].status).toBe(
      "insufficient_data",
    ));
  it("missing denominator label", () => {
    const r = calc({ ...ok, denominatorLabel: null });
    expect(r[1].status).toBe("insufficient_data");
    expect(r[2].status).toBe("insufficient_data");
    expect(r[0].status).toBe("pass");
  });
  it("invalid threshold", () => {
    const r = calc(ok, { income: NaN, debt: 30, securities: 30 });
    expect(r[0].status).toBe("insufficient_data");
    expect(r[0].threshold).toBeNull();
  });
  it("any insufficient ratio makes the derived result insufficient", () =>
    expect(deriveResult(calc({ ...ok, totalRevenue: 0 }))).toBe(
      "insufficient_data",
    ));
});

describe("traceability and determinism", () => {
  it("every result carries formula, inputs and threshold, even when insufficient", () => {
    for (const r of calc({ ...ok, totalRevenue: 0 })) {
      expect(r.formula).toEqual(expect.any(String));
      expect(r.inputs).toBeDefined();
      expect(r.threshold).not.toBeUndefined();
    }
  });
  it("is deterministic", () => expect(calc(ok)).toEqual(calc(ok)));
});
