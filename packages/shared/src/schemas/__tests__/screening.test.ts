import { describe, it, expect } from "vitest";
import {
  screeningQuerySchema,
  createSecuritySchema,
  createMethodologySchema,
  createScreeningReportSchema,
} from "../screening";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const validSecurity = {
  symbol: "aapl",
  name: "Apple Inc.",
  slug: "apple-inc-aapl",
  assetType: "stock" as const,
  exchange: "NASDAQ",
  countryCode: "us",
  sector: "Technology",
};

const validMethodology = {
  slug: "aaoifi-aligned",
  name: "AAOIFI-aligned",
  description: "AAOIFI-aligned screening criteria.",
  businessActivityRules: "Exclude non-permissible primary activities.",
  financialRatioRules: "Debt and securities under 30%; income under 5%.",
  thresholds: { nonPermissibleIncome: 5, debt: 30, securities: 30 },
  sourceUrl: "https://aaoifi.com/standard",
  lastReviewedAt: new Date("2026-10-01"),
};

const validSource = {
  id: crypto.randomUUID(),
  label: "Apple Annual Report 2025",
  url: "https://investor.apple.com/annual-reports",
  sourceType: "official",
  retrievedAt: new Date("2026-09-12"),
};

const validReport = {
  publicId: "aapl-aaoifi-2026-10",
  securityId: crypto.randomUUID(),
  methodologyId: crypto.randomUUID(),
  result: "screened_compliant" as const,
  summaryExplanation: "This company meets the selected screening criteria.",
  dataPeriod: { label: "FY2025 annual report" },
  businessActivity: {
    summary: "Consumer electronics and digital services.",
    nonPermissibleActivities: [],
    nonPermissibleRevenuePercent: 1.8,
  },
  financialRatios: [
    {
      key: "non_permissible_income",
      label: "Non-permissible income",
      value: 1.8,
      threshold: 5,
      unit: "percent" as const,
      passes: true,
      formula: "nonPermissibleRevenue / totalRevenue * 100",
    },
  ],
  sources: [validSource],
  limitations: ["Data is based on the stated reporting period."],
};

const publishable = {
  ...validReport,
  status: "published" as const,
  reviewedBy: "scholar@example.com",
  reviewedAt: new Date("2026-10-01"),
};

// ---------------------------------------------------------------------------
// screeningQuerySchema
// ---------------------------------------------------------------------------

describe("screeningQuerySchema", () => {
  it("parses a valid query with methodology slug", () => {
    const result = screeningQuerySchema.safeParse({
      q: "AAPL",
      methodology: "aaoifi-aligned",
    });
    expect(result.success).toBe(true);
  });

  it("parses a query without optional methodology", () => {
    const result = screeningQuerySchema.safeParse({ q: "TSLA" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.methodology).toBeUndefined();
  });

  it("rejects an empty q string", () => {
    expect(screeningQuerySchema.safeParse({ q: "" }).success).toBe(false);
  });

  it("rejects q that exceeds 50 characters", () => {
    expect(screeningQuerySchema.safeParse({ q: "A".repeat(51) }).success).toBe(
      false,
    );
  });

  it("rejects a methodology that is not a valid slug", () => {
    const result = screeningQuerySchema.safeParse({
      q: "AAPL",
      methodology: "FAKE METHOD!",
    });
    expect(result.success).toBe(false);
  });

  it("rejects when q is missing", () => {
    expect(
      screeningQuerySchema.safeParse({ methodology: "aaoifi-aligned" }).success,
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// createSecuritySchema
// ---------------------------------------------------------------------------

describe("createSecuritySchema", () => {
  it("parses a valid security, uppercasing symbol and country code", () => {
    const result = createSecuritySchema.safeParse(validSecurity);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.symbol).toBe("AAPL");
      expect(result.data.countryCode).toBe("US");
    }
  });

  it("defaults status to 'draft' and assetType to 'stock'", () => {
    const { assetType: _a, ...rest } = validSecurity;
    const result = createSecuritySchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("draft");
      expect(result.data.assetType).toBe("stock");
    }
  });

  it("accepts etf, reit and sukuk asset types", () => {
    for (const assetType of ["etf", "reit", "sukuk"]) {
      expect(
        createSecuritySchema.safeParse({ ...validSecurity, assetType }).success,
      ).toBe(true);
    }
  });

  it("rejects symbol longer than 15 characters", () => {
    expect(
      createSecuritySchema.safeParse({
        ...validSecurity,
        symbol: "TOOLONGTICKERCODE",
      }).success,
    ).toBe(false);
  });

  it("rejects empty name", () => {
    expect(
      createSecuritySchema.safeParse({ ...validSecurity, name: "" }).success,
    ).toBe(false);
  });

  it("rejects invalid assetType", () => {
    expect(
      createSecuritySchema.safeParse({ ...validSecurity, assetType: "crypto" })
        .success,
    ).toBe(false);
  });

  it("rejects a non-2-letter country code", () => {
    expect(
      createSecuritySchema.safeParse({
        ...validSecurity,
        countryCode: "United States",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid slug", () => {
    expect(
      createSecuritySchema.safeParse({ ...validSecurity, slug: "Apple Inc" })
        .success,
    ).toBe(false);
  });

  it("rejects an ISIN that is not 12 characters", () => {
    expect(
      createSecuritySchema.safeParse({ ...validSecurity, isin: "US123" })
        .success,
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// createMethodologySchema
// ---------------------------------------------------------------------------

describe("createMethodologySchema", () => {
  it("parses a valid methodology and defaults status to 'draft'", () => {
    const result = createMethodologySchema.safeParse(validMethodology);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBe("draft");
  });

  it("rejects an invalid sourceUrl", () => {
    expect(
      createMethodologySchema.safeParse({
        ...validMethodology,
        sourceUrl: "not-a-url",
      }).success,
    ).toBe(false);
  });

  it("rejects missing lastReviewedAt", () => {
    const { lastReviewedAt: _l, ...rest } = validMethodology;
    expect(createMethodologySchema.safeParse(rest).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// createScreeningReportSchema
// ---------------------------------------------------------------------------

describe("createScreeningReportSchema", () => {
  it("parses a valid draft report", () => {
    expect(createScreeningReportSchema.safeParse(validReport).success).toBe(
      true,
    );
  });

  it("defaults status to 'draft' when not provided", () => {
    const result = createScreeningReportSchema.safeParse(validReport);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBe("draft");
  });

  it("accepts optional reviewedBy on a draft", () => {
    const result = createScreeningReportSchema.safeParse({
      ...validReport,
      reviewedBy: "scholar@example.com",
    });
    expect(result.success).toBe(true);
    if (result.success)
      expect(result.data.reviewedBy).toBe("scholar@example.com");
  });

  it("coerces ISO date strings in dataPeriod", () => {
    const result = createScreeningReportSchema.safeParse({
      ...validReport,
      dataPeriod: {
        label: "FY2025",
        startDate: "2025-01-01",
        endDate: "2025-12-31",
      },
    });
    expect(result.success).toBe(true);
    if (result.success)
      expect(result.data.dataPeriod.startDate).toBeInstanceOf(Date);
  });

  it("rejects an invalid securityId", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        securityId: "not-a-uuid",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid methodologyId", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        methodologyId: "AAOIFI",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid result", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        result: "approved",
      }).success,
    ).toBe(false);
  });

  it("accepts every defined result state", () => {
    for (const result of [
      "screened_compliant",
      "screened_non_compliant",
      "methodology_dependent",
      "insufficient_data",
      "under_review",
      "archived",
    ]) {
      expect(
        createScreeningReportSchema.safeParse({ ...validReport, result })
          .success,
      ).toBe(true);
    }
  });

  it("rejects summaryExplanation shorter than 10 characters", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        summaryExplanation: "Too short",
      }).success,
    ).toBe(false);
  });

  it("rejects dataPeriod where startDate is after endDate", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        dataPeriod: {
          label: "FY2025",
          startDate: "2025-12-31",
          endDate: "2025-01-01",
        },
      }).success,
    ).toBe(false);
  });

  // --- business activity ---------------------------------------------------

  it("rejects nonPermissibleRevenuePercent above 100", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        businessActivity: {
          ...validReport.businessActivity,
          nonPermissibleRevenuePercent: 150,
        },
      }).success,
    ).toBe(false);
  });

  it("rejects negative nonPermissibleRevenuePercent", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        businessActivity: {
          ...validReport.businessActivity,
          nonPermissibleRevenuePercent: -1,
        },
      }).success,
    ).toBe(false);
  });

  it("rejects an empty business activity summary", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        businessActivity: { ...validReport.businessActivity, summary: "" },
      }).success,
    ).toBe(false);
  });

  // --- financial ratios ----------------------------------------------------

  it("rejects a ratio with an invalid unit", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        financialRatios: [{ ...validReport.financialRatios[0], unit: "bps" }],
      }).success,
    ).toBe(false);
  });

  it("rejects a ratio that passes/fails without a threshold", () => {
    const { threshold: _t, ...noThreshold } = validReport.financialRatios[0];
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        financialRatios: [noThreshold],
      }).success,
    ).toBe(false);
  });

  it("accepts a ratio with no pass/fail and no threshold", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        financialRatios: [
          { key: "debt", label: "Debt", unit: "percent" as const },
        ],
      }).success,
    ).toBe(true);
  });

  // --- sources -------------------------------------------------------------

  it("rejects a source with an invalid URL", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        sources: [{ ...validSource, url: "not-a-url" }],
      }).success,
    ).toBe(false);
  });

  it("rejects a source with an invalid sourceType", () => {
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        sources: [{ ...validSource, sourceType: "wikipedia" }],
      }).success,
    ).toBe(false);
  });

  it("accepts multiple sources", () => {
    const extraSource = {
      id: crypto.randomUUID(),
      label: "AAOIFI Standard",
      url: "https://aaoifi.com/standard",
      sourceType: "news",
      retrievedAt: new Date("2026-02-01"),
    };
    expect(
      createScreeningReportSchema.safeParse({
        ...validReport,
        sources: [validSource, extraSource],
      }).success,
    ).toBe(true);
  });

  // --- publish rules -------------------------------------------------------

  describe("publishing", () => {
    it("accepts a fully reviewed, sourced report", () => {
      const result = createScreeningReportSchema.safeParse(publishable);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.status).toBe("published");
    });

    it("rejects publishing without reviewedBy", () => {
      const { reviewedBy: _r, ...rest } = publishable;
      const result = createScreeningReportSchema.safeParse(rest);
      expect(result.success).toBe(false);
      if (!result.success)
        expect(result.error.issues.map((i) => i.path[0])).toContain(
          "reviewedBy",
        );
    });

    it("rejects publishing without reviewedAt", () => {
      const { reviewedAt: _r, ...rest } = publishable;
      const result = createScreeningReportSchema.safeParse(rest);
      expect(result.success).toBe(false);
      if (!result.success)
        expect(result.error.issues.map((i) => i.path[0])).toContain(
          "reviewedAt",
        );
    });

    it("rejects publishing with no sources", () => {
      expect(
        createScreeningReportSchema.safeParse({ ...publishable, sources: [] })
          .success,
      ).toBe(false);
    });

    it("rejects publishing with no limitations", () => {
      expect(
        createScreeningReportSchema.safeParse({
          ...publishable,
          limitations: [],
        }).success,
      ).toBe(false);
    });

    it("allows a draft with no reviewer, sources or limitations", () => {
      expect(
        createScreeningReportSchema.safeParse({
          ...validReport,
          sources: [],
          limitations: [],
        }).success,
      ).toBe(true);
    });
  });
});
