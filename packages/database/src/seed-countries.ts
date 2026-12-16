import {
  regulatoryNoteSchema,
  restrictionSchema,
} from "@sahihfolio/shared";
import { eq } from "drizzle-orm";
import { countries, sources } from "./schema";
import { db } from ".";

const sourceDefs = {
  US: {
    label: "U.S. Securities and Exchange Commission",
    url: "https://www.sec.gov",
    sourceType: "regulator",
    confidence: "high",
  },
  GB: {
    label: "U.K. Financial Conduct Authority",
    url: "https://www.fca.org.uk",
    sourceType: "regulator",
    confidence: "high",
  },
  CA_CIRO: {
    label: "Canadian Investment Regulatory Organization",
    url: "https://www.ciro.ca",
    sourceType: "regulator",
    confidence: "high",
  },
  CA_CRA: {
    label: "Canada Revenue Agency",
    url: "https://www.canada.ca/en/revenue-agency.html",
    sourceType: "regulator",
    confidence: "high",
  },
  MY_SC: {
    label: "Securities Commission Malaysia",
    url: "https://www.sc.com.my",
    sourceType: "regulator",
    confidence: "high",
  },
  MY_BNM: {
    label: "Bank Negara Malaysia",
    url: "https://www.bnm.gov.my",
    sourceType: "regulator",
    confidence: "high",
  },
  SG: {
    label: "Monetary Authority of Singapore",
    url: "https://www.mas.gov.sg",
    sourceType: "regulator",
    confidence: "high",
  },
  SA: {
    label: "Saudi CMA – Foreign Investors",
    url: "https://cma.gov.sa/en/Market/QFI/Pages/default.aspx",
    sourceType: "regulator",
    confidence: "high",
  },
  TR: {
    label: "Türkiye CMB – General Information for Foreign Investors",
    url: "https://cmb.gov.tr/investors/general-information-for-foreign-investors",
    sourceType: "regulator",
    confidence: "high",
  },
  PK_SBP: {
    label: "State Bank of Pakistan – FE Manual, Chapter 20 (Securities)",
    url: "https://www.sbp.org.pk/fe_manual/chapters/chapter20.htm",
    sourceType: "regulator",
    confidence: "high",
  },
  PK_PSX: {
    label: "Pakistan Stock Exchange – Foreign Investors (Non-Pakistanis)",
    url: "https://psx.com.pk/psx/resources-and-tools/investors/foreign-investors-non-pakistanis",
    sourceType: "official",
    confidence: "medium",
  },
  ID: {
    label: "OJK via ASEAN Capital Markets Forum – FAQ",
    url: "https://acmf.assistasia.org/members/otoritas-jasa-keuangan-indonesia",
    sourceType: "regulator",
    confidence: "medium",
  },
  AE: {
    label: "Dubai Financial Market – FAQs",
    url: "https://assets.dfm.ae/other/faqs",
    sourceType: "official",
    confidence: "high",
  },
  AU_ASX: {
    label: "ASX – Frequently asked questions",
    url: "https://www.asx.com.au/investors/investment-tools-and-resources/faq",
    sourceType: "official",
    confidence: "medium",
  },
  BN_STATE: {
    label: "US State Dept – 2026 Investment Climate Statements: Brunei",
    url: "https://www.state.gov/reports/2026-investment-climate-statements/brunei",
    sourceType: "other",
    confidence: "high",
  },
  BN_ADB: {
    label: "ADB AsianBondsOnline – Brunei Legal and Regulatory Framework (2017)",
    url: "https://asianbondsonline.adb.org/documents/abmg/abmf_bru_bmg2017-chp2.pdf",
    sourceType: "research",
    confidence: "medium",
  },
  BD_DSE: {
    label: "Dhaka Stock Exchange – Foreign investors guide",
    url: "https://www.dse.com.bd/foreign-investors",
    sourceType: "official",
    confidence: "high",
  },
  BD_BB: {
    label: "Bangladesh Bank – Foreign Investment in Bangladesh (FE Guidelines, Ch. 9)",
    url: "https://www.bb.org.bd/aboutus/regulationguideline/foreignexchange/feguidevol1/9_a.pdf",
    sourceType: "regulator",
    confidence: "high",
  },
} as const;

const RETRIEVED_AT = "2026-12-16T00:00:00.000Z";

async function ensureSource(def: (typeof sourceDefs)[keyof typeof sourceDefs]) {
  const [existing] = await db
    .select()
    .from(sources)
    .where(eq(sources.url, def.url))
    .limit(1);

  const row =
    existing ??
    (await db.insert(sources).values({ ...def, retrievedAt: new Date(RETRIEVED_AT) }).returning())[0];

  return {
    id: row.id,
    label: def.label,
    url: def.url,
    sourceType: def.sourceType,
    retrievedAt: RETRIEVED_AT,
    confidence: def.confidence,
  };
}

export async function getCountryCompliance() {
  const S = {
    US: await ensureSource(sourceDefs.US),
    GB: await ensureSource(sourceDefs.GB),
    CA_CIRO: await ensureSource(sourceDefs.CA_CIRO),
    CA_CRA: await ensureSource(sourceDefs.CA_CRA),
    MY_SC: await ensureSource(sourceDefs.MY_SC),
    MY_BNM: await ensureSource(sourceDefs.MY_BNM),
    SG: await ensureSource(sourceDefs.SG),
    SA: await ensureSource(sourceDefs.SA),
    TR: await ensureSource(sourceDefs.TR),
    PK_SBP: await ensureSource(sourceDefs.PK_SBP),
    PK_PSX: await ensureSource(sourceDefs.PK_PSX),
    ID: await ensureSource(sourceDefs.ID),
    AE: await ensureSource(sourceDefs.AE),
    AU_ASX: await ensureSource(sourceDefs.AU_ASX),
    BN_STATE: await ensureSource(sourceDefs.BN_STATE),
    BN_ADB: await ensureSource(sourceDefs.BN_ADB),
    BD_DSE: await ensureSource(sourceDefs.BD_DSE),
    BD_BB: await ensureSource(sourceDefs.BD_BB),
  };

  const countryCompliance = {
    US: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary: "Broker-dealers are regulated by the SEC and FINRA.",
          detail:
            "SIPC coverage may apply to eligible securities held through member brokers, subject to program limits and conditions.",
          appliesTo: ["retail"],
          source: S.US,
        },
      ],
      restrictions: [
        {
          type: "product",
          summary:
            "Private sukuk and certain private placements may be restricted to accredited or qualified investors.",
          severity: "conditional",
          appliesTo: ["retail"],
          source: S.US,
        },
      ],
    },
    GB: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary:
            "UK financial-services firms may be authorised and regulated by the Financial Conduct Authority.",
          detail:
            "FSCS protection can apply to eligible deposits and investments, subject to eligibility and limits.",
          appliesTo: ["retail"],
          source: S.GB,
        },
      ],
      restrictions: [
        {
          type: "product",
          summary:
            "PRIIPs rules can restrict UK retail access to certain non-UCITS US ETFs.",
          severity: "conditional",
          appliesTo: ["retail"],
          source: S.GB,
        },
      ],
    },
    CA: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary: "Canadian investment dealers may be regulated by CIRO.",
          detail:
            "CIPF coverage may apply to eligible client assets held through member firms, subject to program limits.",
          appliesTo: ["retail"],
          source: S.CA_CIRO,
        },
      ],
      restrictions: [
        {
          type: "tax",
          summary:
            "US dividend withholding tax may apply to US-listed securities held in a TFSA.",
          severity: "informational",
          appliesTo: ["retail"],
          source: S.CA_CRA,
        },
      ],
    },
    MY: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary:
            "The Securities Commission Malaysia regulates capital-market participants.",
          detail:
            "The SC Shariah Advisory Council publishes Shariah-compliant securities lists on a periodic basis.",
          appliesTo: ["retail"],
          source: S.MY_SC,
        },
      ],
      restrictions: [
        {
          type: "currency",
          summary:
            "Foreign-exchange controls may apply to certain cross-border transfers and investment transactions.",
          severity: "conditional",
          appliesTo: ["retail"],
          source: S.MY_BNM,
        },
      ],
    },
    SG: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary:
            "Financial institutions may be regulated by the Monetary Authority of Singapore.",
          appliesTo: ["retail"],
          source: S.SG,
        },
      ],
      restrictions: [],
    },
    SA: {
      regulatoryNotes: [
        {
          category: "cross_border",
          summary:
            "Foreign natural persons, whether resident or non-resident, may invest in the Main Market (TASI), the Nomu parallel market, sukuk and debt instruments, and investment funds.",
          appliesTo: ["foreign individuals"],
          source: S.SA,
        },
      ],
      restrictions: [],
    },
    TR: {
      regulatoryNotes: [
        {
          category: "cross_border",
          summary:
            "The CMB states there are no restrictions on foreign portfolio investors trading in Turkish capital markets, and non-residents may freely buy and sell securities.",
          appliesTo: ["foreign individuals", "foreign institutions"],
          source: S.TR,
        },
      ],
      restrictions: [
        {
          type: "brokerage",
          summary:
            "Foreign investors should use a Turkish intermediary institution for securities activities.",
          severity: "conditional",
          appliesTo: ["foreign individuals", "foreign institutions"],
          source: S.TR,
        },
      ],
    },
    PK: {
      regulatoryNotes: [
        {
          category: "cross_border",
          summary:
            "Foreign persons, institutions and non-resident Pakistanis can invest in securities listed on the Pakistan Stock Exchange.",
          appliesTo: ["foreign individuals", "non-resident Pakistanis"],
          source: S.PK_PSX,
        },
        {
          category: "cross_border",
          summary:
            "Non-residents trade through a Special Convertible Rupee Account (SCRA), which can be funded by remittances from abroad.",
          appliesTo: ["non-resident investors"],
          source: S.PK_SBP,
        },
      ],
      restrictions: [
        {
          type: "currency",
          summary:
            "Foreign investors must open an SCRA with an authorised dealer bank to invest under the Foreign Portfolio Investment scheme.",
          severity: "conditional",
          appliesTo: ["non-resident investors"],
          source: S.PK_PSX,
        },
      ],
    },
    ID: {
      regulatoryNotes: [
        {
          category: "licensing",
          summary:
            "Non-resident investors access Indonesian listed securities through an OJK-licensed securities company or custodian bank, which handles customer due diligence and sets up the securities account.",
          appliesTo: ["non-resident investors"],
          source: S.ID,
        },
        {
          category: "other",
          summary:
            "The intermediary arranges a Single Investor Identification (SID) issued through KSEI.",
          appliesTo: ["non-resident investors"],
          source: S.ID,
        },
      ],
      restrictions: [
        {
          type: "brokerage",
          summary:
            "Access requires an OJK-licensed securities company or custodian bank; direct access without an intermediary is not described.",
          severity: "conditional",
          appliesTo: ["non-resident investors"],
          source: S.ID,
        },
      ],
    },
    AE: {
      regulatoryNotes: [
        {
          category: "other",
          summary:
            "Dubai CSD issues a National Investor Number (NIN) to investors of any nationality based in any country, which is needed to trade DFM and Nasdaq Dubai listed securities.",
          appliesTo: ["resident investors", "non-resident investors"],
          source: S.AE,
        },
        {
          category: "other",
          summary:
            "ADX investors still need a DFM NIN to invest in DFM-listed ETFs.",
          appliesTo: ["ADX investors"],
          source: S.AE,
        },
      ],
      restrictions: [
        {
          type: "residency",
          summary:
            "UAE residents need an Emirates ID and a DFM investor number (NIN) to subscribe; non-residents can also apply for a NIN.",
          severity: "informational",
          appliesTo: ["UAE residents"],
          source: S.AE,
        },
      ],
    },
    AU: {
      regulatoryNotes: [
        {
          category: "other",
          summary:
            "Buying or selling shares on the ASX requires a CHESS sponsoring broker.",
          appliesTo: ["all investors"],
          source: S.AU_ASX,
        },
      ],
      restrictions: [
        {
          type: "brokerage",
          summary:
            "Investors outside Australia need an international broker in their country of residence that allows trading of ASX-listed securities.",
          severity: "conditional",
          appliesTo: ["non-resident investors"],
          source: S.AU_ASX,
        },
      ],
    },
    BN: {
      regulatoryNotes: [
        {
          category: "cross_border",
          summary:
            "Brunei has no domestic stock exchange or public equity market. The government announced in March 2026 plans to launch a national securities exchange in 2027, run by Bursa Brunei Darussalam (BNX).",
          appliesTo: ["all investors"],
          source: S.BN_STATE,
        },
        {
          category: "cross_border",
          summary:
            "Capital markets are governed by the Securities Markets Order, 2013 and the Securities Markets Regulations, 2015, administered by Brunei Darussalam Central Bank.",
          appliesTo: ["all investors"],
          source: S.BN_STATE,
        },
        {
          category: "cross_border",
          summary:
            "Non-residents can participate freely in the Brunei bond market, including sukuk, with no specific market-entry requirements.",
          appliesTo: ["non-resident investors"],
          source: S.BN_ADB,
          detail:
            "Based on a 2017 ADB document; confirm this is still current before publishing.",
        },
      ],
      restrictions: [
        {
          type: "market",
          summary:
            "No local equity market currently exists, so there are no domestic listed shares to buy through a local exchange.",
          severity: "blocking",
          appliesTo: ["local equity investing"],
          source: S.BN_STATE,
        },
      ],
    },
    BD: {
      regulatoryNotes: [
        {
          category: "cross_border",
          summary:
            "Any foreigner, whether living in Bangladesh or abroad, counts as a foreign investor, and non-resident Bangladeshis may also buy Bangladeshi shares and securities.",
          appliesTo: ["foreign individuals", "non-resident Bangladeshis"],
          source: S.BD_BB,
        },
        {
          category: "other",
          summary:
            "A foreign investor opens a Non-resident Investor's Taka Account (NITA) with an authorised dealer bank or through a custodian, opens a BO account through the custodian, and may then open a trading account with a broker.",
          appliesTo: ["non-resident investors"],
          source: S.BD_DSE,
        },
      ],
      restrictions: [
        {
          type: "currency",
          summary:
            "Investments must be funded with freely convertible foreign currency remitted through the banking channel, and repatriation of dividends and sale proceeds goes through the NITA.",
          severity: "conditional",
          appliesTo: ["non-resident investors"],
          source: S.BD_BB,
        },
      ],
    },
  } as const;

  // validate before inserting
  return Object.fromEntries(
    Object.entries(countryCompliance).map(([code, v]) => [
      code,
      {
        regulatoryNotes: v.regulatoryNotes.map((n) =>
          regulatoryNoteSchema.parse(n),
        ),
        restrictions: v.restrictions.map((r) =>
          restrictionSchema.parse(r),
        ),
      },
    ]),
  );
}

export async function seed() {
  console.log("🌱 Seeding Sahihfolio database - country data...");

  const complianceData = await getCountryCompliance();

  const newCountries = [
    {
      code: "US", name: "United States", currency: "USD",
      sourceUrls: ["https://www.sec.gov/"],
    },
    {
      code: "GB", name: "United Kingdom", currency: "GBP",
      sourceUrls: ["https://www.fca.org.uk/"],
    },
    {
      code: "CA", name: "Canada", currency: "CAD",
      sourceUrls: ["https://www.ciro.ca/", "https://www.canada.ca/en/revenue-agency.html"],
    },
    {
      code: "MY", name: "Malaysia", currency: "MYR",
      sourceUrls: ["https://www.sc.com.my/", "https://www.bnm.gov.my"],
    },
    {
      code: "SG", name: "Singapore", currency: "SGD",
      sourceUrls: ["https://www.mas.gov.sg/"],
    },
    {
      code: "AE", name: "United Arab Emirates", currency: "AED",
      sourceUrls: ["https://www.sca.gov.ae/"]
    },
    {
      code: "SA", name: "Saudi Arabia", currency: "SAR",
      sourceUrls: ["https://cma.gov.sa/en/Market/QFI/Pages/default.aspx"]
    },
    {
      code: "ID", name: "Indonesia", currency: "IDR",
      sourceUrls: ["https://www.ojk.go.id/en"]
    },
    {
      code: "PK", name: "Pakistan", currency: "PKR",
      sourceUrls: ["https://www.secp.gov.pk/", "https://www.psx.com.pk/"]
    },
    {
      code: "AU", name: "Australia", currency: "AUD",
      sourceUrls: ["https://asic.gov.au/"]
    },
    {
      code: "BN", name: "Brunei", currency: "BND",
      sourceUrls: ["https://www.ambd.gov.bn/"]
    },
    {
      code: "TR", name: "Türkiye", currency: "TRY",
      sourceUrls: ["https://cmb.gov.tr/investors/general-information-for-foreign-investors"]
    },
    {
      code: "BD", name: "Bangladesh", currency: "BDT",
      sourceUrls: ["https://www.bsec.gov.bd/"],

    },
  ] as const;

  for (const c of newCountries) {
    await db
      .insert(countries)
      .values({
        code: c.code,
        name: c.name,
        currency: c.currency,
        regulatoryNotes: complianceData[c.code].regulatoryNotes,
        restrictions: complianceData[c.code].restrictions,
        sourceUrls: [...c.sourceUrls],
        lastReviewedAt: new Date(),
        status: "published",
      })
      .onConflictDoNothing({ target: countries.code });
  }

  console.log("✅ Sahihfolio country data seeded successfully!");
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((error: unknown) => {
      console.error("❌ Seed failed:", error);

      const cause = (error as { cause?: unknown })?.cause;
      if (cause) {
        console.error("Underlying database error:", cause);
      }

      process.exit(1);
    });
}