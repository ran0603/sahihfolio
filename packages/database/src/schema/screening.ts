import { Threshold, SourceInput } from "@sahihfolio/shared";
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  integer,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
};

export const securities = pgTable(
  "securities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbol: varchar("symbol", { length: 15 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    assetType: varchar("asset_type", { length: 20 }).default("stock").notNull(), // stock | etf | reit | sukuk
    exchange: varchar("exchange", { length: 50 }).notNull(),
    countryCode: varchar("country_code", { length: 2 }).notNull(),
    sector: varchar("sector", { length: 100 }),
    industry: varchar("industry", { length: 100 }),
    isin: varchar("isin", { length: 12 }),
    status: varchar("status", { length: 20 }).default("draft").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("securities_slug_uq").on(t.slug),
    uniqueIndex("securities_symbol_exchange_uq").on(t.symbol, t.exchange),
    index("securities_symbol_idx").on(t.symbol),
    index("securities_isin_idx").on(t.isin),
    index("securities_status_idx").on(t.status),
  ],
);

export const screeningMethodologies = pgTable(
  "screening_methodologies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description").notNull(),
    businessActivityRules: text("business_activity_rules").notNull(),
    financialRatioRules: text("financial_ratio_rules").notNull(),
    // thresholds as data, e.g. { nonPermissibleIncome: 5, debt: 30, securities: 30 }
    thresholds: jsonb("thresholds").$type<Threshold[]>().default([]).notNull(),
    sourceUrl: text("source_url").notNull(),
    lastReviewedAt: timestamp("last_reviewed_at", {
      withTimezone: true,
    }).notNull(),
    status: varchar("status", { length: 20 }).default("draft").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("methodologies_slug_uq").on(t.slug),
    index("methodologies_status_idx").on(t.status),
  ],
);

export type BusinessActivity = {
  summary: string;
  nonPermissibleActivities: string[];
  nonPermissibleRevenuePercent?: number;
  calculationBasis?: string;
  notes?: string;
  segments?: {
    name?: string;
    treatment?: string;
    revenueSharePercent?: number;
  }[];
};

export type FinancialRatio = {
  key: string;
  label: string;
  value?: number;
  threshold?: number;
  unit: "percent" | "ratio" | "currency";
  passes?: boolean;
  formula?: string;
  inputs?: Record<string, number | string>;
  notes?: string;
};

export const screeningReports = pgTable(
  "screening_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    publicId: varchar("public_id", { length: 80 }).notNull(), // e.g. aapl-aaoifi-2026-10
    securityId: uuid("security_id")
      .notNull()
      .references(() => securities.id, { onDelete: "restrict" }),
    methodologyId: uuid("methodology_id")
      .notNull()
      .references(() => screeningMethodologies.id, { onDelete: "restrict" }),
    version: integer("version").default(1).notNull(),
    result: varchar("result", { length: 30 }).notNull(),
    status: varchar("status", { length: 20 }).default("draft").notNull(), // draft | published | superseded | archived
    summaryExplanation: text("summary_explanation").notNull(),
    dataPeriod: jsonb("data_period")
      .$type<{
        label: string;
        startDate?: string | Date;
        endDate?: string | Date;
      }>()
      .notNull(),
    businessActivity: jsonb("business_activity")
      .$type<BusinessActivity>()
      .notNull(),
    financialRatios: jsonb("financial_ratios")
      .$type<FinancialRatio[]>()
      .default([])
      .notNull(),
    sources: jsonb("sources").$type<SourceInput[]>().default([]).notNull(),
    limitations: jsonb("limitations").$type<string[]>().default([]).notNull(),
    editorialNotes: text("editorial_notes"),
    reviewedBy: varchar("reviewed_by", { length: 100 }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    ratioInputs: jsonb("ratio_inputs"), // saved form inputs, used to detect stale ratios
    resultOverrideReason: text("result_override_reason"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("reports_public_id_uq").on(t.publicId),
    index("reports_security_idx").on(t.securityId),
    index("reports_methodology_idx").on(t.methodologyId),
    index("reports_status_idx").on(t.status),
    index("reports_security_method_status_idx").on(
      t.securityId,
      t.methodologyId,
      t.status,
    ),
    check(
      "reports_published_requires_review",
      sql`${t.status} <> 'published' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`,
    ),
  ],
);

export const screeningReportVersions = pgTable(
  "screening_report_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => screeningReports.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    publishedBy: varchar("published_by", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("report_versions_report_version_uq").on(t.reportId, t.version),
  ],
);

export type SecurityRow = typeof securities.$inferSelect;
export type NewSecurityRow = typeof securities.$inferInsert;
export type ScreeningMethodologyRow =
  typeof screeningMethodologies.$inferSelect;
export type ScreeningReportRow = typeof screeningReports.$inferSelect;
export type NewScreeningReportRow = typeof screeningReports.$inferInsert;
export type ScreeningReportVersionRow =
  typeof screeningReportVersions.$inferSelect;
