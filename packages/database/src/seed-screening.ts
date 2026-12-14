import { db } from "./node-client";
import {
  securities,
  screeningMethodologies,
  screeningReports,
  screeningReportVersions,
} from "./schema";

const RETRIEVED_AT = new Date("2026-01-15T00:00:00Z");
const REVIEWED_AT = new Date("2026-01-20T00:00:00Z");

const SECURITY_ID = "11111111-1111-4111-8111-111111111111";
const METHODOLOGY_ID = "22222222-2222-4222-8222-222222222222";
const REPORT_ID = "33333333-3333-4333-8333-333333333333";
const SOURCE_ID = "44444444-4444-4444-8444-444444444444";

export async function seed() {
  console.log("🌱 Seeding Sahihfolio database...");

  await db.transaction(async (tx) => {
    await tx
      .insert(securities)
      .values({
        id: SECURITY_ID,
        symbol: "AAPL",
        name: "Apple Inc.",
        slug: "apple-inc-aapl",
        assetType: "stock",
        exchange: "NASDAQ",
        countryCode: "US",
        sector: "Information Technology",
        status: "published",
      })
      .onConflictDoNothing();

    await tx
      .insert(screeningMethodologies)
      .values({
        id: METHODOLOGY_ID,
        slug: "aaoifi-aligned",
        name: "AAOIFI-aligned",
        description:
          "Screens business activity and three financial ratios against AAOIFI-aligned criteria.",
        businessActivityRules:
          "Exclude issuers whose core business is in non-permissible activities; report any non-permissible revenue.",
        financialRatioRules:
          "Non-permissible income, interest-bearing debt and interest-bearing securities, each measured against a stated denominator.",
        thresholds: [
          {
            key: "non_permissible_income",
            label: "Non-permissible income",
            max: 5,
            unit: "percent",
            denominator: "Total revenue",
          },
          {
            key: "interest_bearing_debt",
            label: "Interest-bearing debt",
            max: 30,
            unit: "percent",
            denominator: "Market cap or total assets",
          },
          {
            key: "interest_bearing_securities",
            label: "Interest-bearing securities",
            max: 30,
            unit: "percent",
            denominator: "Market cap or total assets",
          },
        ],
        sourceUrl: "https://example.com/methodology", // replace with the primary AAOIFI source
        lastReviewedAt: new Date(),
        status: "draft",
      })
      .onConflictDoNothing();

    const report = {
      id: REPORT_ID,
      publicId: "aapl-aaoifi-2026-10",
      securityId: SECURITY_ID,
      methodologyId: METHODOLOGY_ID,
      version: 1,
      result: "screened_compliant" as const,
      status: "published" as const,
      summaryExplanation:
        "Apple Inc. meets standard AAOIFI business-activity criteria. Core revenue derives from consumer hardware and software services. Minor non-permissible interest income is under the 5% threshold; leverage and interest-bearing debt to market capitalisation ratios remain within acceptable thresholds.",
      dataPeriod: { label: "FY2025 annual report" }, // adjust to the filing you actually used
      businessActivity: {
        summary: "Consumer electronics, software and digital services.",
        nonPermissibleActivities: [
          "Financial services (e.g. Apple Card interest)",
        ],
        nonPermissibleRevenuePercent: 1.5,
        calculationBasis:
          "Revenue from financial services, including Apple Card interest, is estimated below 1.5% of total revenue.",
      },
      financialRatios: [
        {
          key: "non_permissible_income",
          label: "Non-permissible income / total revenue",
          value: 1.5,
          threshold: 5,
          unit: "percent" as const,
          passes: true,
          formula: "nonPermissibleRevenue / totalRevenue * 100",
        },
        {
          key: "interest_bearing_debt",
          label: "Interest-bearing debt / market capitalisation",
          value: 3.8,
          threshold: 30,
          unit: "percent" as const,
          passes: true,
          formula: "interestBearingDebt / avgMarketCap24m * 100",
          notes: "Denominator is the 24-month average market capitalisation.",
        },
        {
          key: "liquid_assets",
          label: "Liquid assets / market capitalisation",
          value: 4.5,
          threshold: 30,
          unit: "percent" as const,
          passes: true,
          formula: "liquidAssets / avgMarketCap24m * 100",
        },
      ],
      sources: [
        {
          id: SOURCE_ID,
          label: "Apple Inc. Form 10-K SEC filing",
          url: "https://www.sec.gov/edgar/browse/?CIK=320193",
          sourceType: "regulator" as const,
          confidence: "high" as const,
          retrievedAt: RETRIEVED_AT,
        },
      ],
      limitations: [
        "Data is based on the stated reporting period.",
        "Screening methodologies differ.",
        "Corporate actions, acquisitions, and new disclosures can change results.",
        "A screening result is not a personal religious ruling.",
        "Verify the latest provider or scholarly guidance before acting.",
      ],
      reviewedBy: "Sahihfolio Research Desk",
      reviewedAt: REVIEWED_AT,
      publishedAt: REVIEWED_AT,
      expiresAt: new Date(REVIEWED_AT.getTime() + 90 * 24 * 60 * 60 * 1000),
    };

    await tx.insert(screeningReports).values(report).onConflictDoNothing();

    await tx
      .insert(screeningReportVersions)
      .values({
        reportId: REPORT_ID,
        version: 1,
        snapshot: report,
        publishedBy: "Sahihfolio Research Desk",
      })
      .onConflictDoNothing();
  });

  console.log("✅ Sahihfolio database seeded successfully!");
}
