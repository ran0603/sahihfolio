-- NOTE: unrelated to issue #19. Consider moving to its own migration.
-- Pre-check: SELECT DISTINCT product_interest FROM email_captures;
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DEFAULT 'unset'::text;--> statement-breakpoint
DROP TYPE "public"."product_interest";--> statement-breakpoint
CREATE TYPE "public"."product_interest" AS ENUM('all', 'unsure', 'unset', 'stock', 'etf', 'reit', 'sukuk');--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DEFAULT 'unset'::"public"."product_interest";--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DATA TYPE "public"."product_interest" USING "product_interest"::"public"."product_interest";--> statement-breakpoint

-- ---------- New tables ----------
CREATE TABLE "screening_methodologies" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" varchar(80) NOT NULL,
  "name" varchar(100) NOT NULL,
  "description" text NOT NULL,
  "business_activity_rules" text NOT NULL,
  "financial_ratio_rules" text NOT NULL,
  "thresholds" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "source_url" text NOT NULL,
  "last_reviewed_at" timestamp with time zone NOT NULL,
  "status" varchar(20) DEFAULT 'draft' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "securities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "symbol" varchar(15) NOT NULL,
  "name" varchar(200) NOT NULL,
  "slug" varchar(120) NOT NULL,
  "asset_type" varchar(20) DEFAULT 'stock' NOT NULL,
  "exchange" varchar(50) NOT NULL,
  "country_code" varchar(2) NOT NULL,
  "sector" varchar(100),
  "industry" varchar(100),
  "isin" varchar(12),
  "status" varchar(20) DEFAULT 'draft' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "screening_report_versions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "report_id" uuid NOT NULL,
  "version" integer NOT NULL,
  "snapshot" jsonb NOT NULL,
  "published_by" varchar(100) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint

-- ---------- screening_reports: add new columns as NULLABLE first ----------
ALTER TABLE "screening_reports" ADD COLUMN "public_id" varchar(80);--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "security_id" uuid;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "methodology_id" uuid;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "result" varchar(30);--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "data_period" jsonb;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "limitations" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "editorial_notes" text;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint

-- ---------- Backfill from legacy columns (no-ops on empty tables) ----------
-- Country names -> ISO codes: extend the CASE; 'XX' marks rows to fix by hand.
INSERT INTO "securities" ("symbol","name","slug","asset_type","exchange","country_code","sector")
SELECT DISTINCT ON (upper("ticker"), "exchange")
  upper("ticker"), "company_name",
  lower("ticker") || '-' || trim(both '-' from lower(regexp_replace("exchange",'[^a-zA-Z0-9]+','-','g'))),
  CASE WHEN "asset_type" IN ('stock','etf','reit','sukuk') THEN "asset_type" ELSE 'stock' END,
  "exchange",
  CASE "country" WHEN 'United States' THEN 'US' WHEN 'Malaysia' THEN 'MY' WHEN 'United Kingdom' THEN 'GB' ELSE 'XX' END,
  "sector"
FROM "screening_reports"
ORDER BY upper("ticker"), "exchange", "created_at" DESC;--> statement-breakpoint

INSERT INTO "screening_methodologies"
  ("slug","name","description","business_activity_rules","financial_ratio_rules","source_url","last_reviewed_at")
SELECT DISTINCT
  lower(regexp_replace("methodology",'[^a-zA-Z0-9]+','-','g')), "methodology",
  'Migrated from legacy report data. Needs review.',
  'To be completed.', 'To be completed.',
  'https://example.invalid/needs-source', now()
FROM "screening_reports";--> statement-breakpoint

UPDATE "screening_reports" r SET
  "security_id" = s."id",
  "methodology_id" = m."id",
  "result" = r."screening_result",
  "data_period" = '{"label":"Legacy (unspecified)"}'::jsonb,
  "public_id" = lower(r."ticker") || '-' || left(r."id", 8)
FROM "securities" s, "screening_methodologies" m
WHERE s."symbol" = upper(r."ticker") AND s."exchange" = r."exchange"
  AND m."slug" = lower(regexp_replace(r."methodology",'[^a-zA-Z0-9]+','-','g'));--> statement-breakpoint

-- Published rows must have a reviewer to satisfy the new CHECK; demote the rest.
UPDATE "screening_reports" SET "status" = 'draft'
WHERE "status" = 'published' AND ("reviewed_by" IS NULL OR "reviewed_at" IS NULL);--> statement-breakpoint

-- ---------- Tighten constraints ----------
ALTER TABLE "screening_reports" ALTER COLUMN "public_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "security_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "methodology_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "result" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "data_period" SET NOT NULL;--> statement-breakpoint

-- varchar -> uuid needs USING; non-UUID legacy ids get a fresh UUID
ALTER TABLE "screening_reports" ALTER COLUMN "id" SET DATA TYPE uuid
  USING (CASE WHEN "id" ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN "id"::uuid ELSE gen_random_uuid() END);--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "financial_ratios" SET DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "reviewed_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "reviewed_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "screening_reports" ALTER COLUMN "expires_at" DROP NOT NULL;--> statement-breakpoint

-- ---------- Drop legacy columns (data already moved) ----------
ALTER TABLE "screening_reports" DROP COLUMN "ticker";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "company_name";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "exchange";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "asset_type";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "country";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "sector";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "screening_result";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "methodology";--> statement-breakpoint
ALTER TABLE "screening_reports" DROP COLUMN "disclaimer";--> statement-breakpoint

-- ---------- Foreign keys, indexes, check ----------
ALTER TABLE "screening_reports" ADD CONSTRAINT "screening_reports_security_id_securities_id_fk" FOREIGN KEY ("security_id") REFERENCES "public"."securities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD CONSTRAINT "screening_reports_methodology_id_screening_methodologies_id_fk" FOREIGN KEY ("methodology_id") REFERENCES "public"."screening_methodologies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screening_report_versions" ADD CONSTRAINT "screening_report_versions_report_id_screening_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."screening_reports"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint

CREATE UNIQUE INDEX "methodologies_slug_uq" ON "screening_methodologies" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "methodologies_status_idx" ON "screening_methodologies" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "securities_slug_uq" ON "securities" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "securities_symbol_exchange_uq" ON "securities" USING btree ("symbol","exchange");--> statement-breakpoint
CREATE INDEX "securities_isin_idx" ON "securities" USING btree ("isin");--> statement-breakpoint
CREATE INDEX "securities_status_idx" ON "securities" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_public_id_uq" ON "screening_reports" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "reports_methodology_idx" ON "screening_reports" USING btree ("methodology_id");--> statement-breakpoint
CREATE INDEX "reports_status_idx" ON "screening_reports" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reports_security_method_status_idx" ON "screening_reports" USING btree ("security_id","methodology_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "report_versions_report_version_uq" ON "screening_report_versions" USING btree ("report_id","version");--> statement-breakpoint

ALTER TABLE "screening_reports" ADD CONSTRAINT "reports_published_requires_review" CHECK ("screening_reports"."status" <> 'published' OR ("screening_reports"."reviewed_by" IS NOT NULL AND "screening_reports"."reviewed_at" IS NOT NULL));--> statement-breakpoint

-- ---------- Snapshot existing published reports as v1 ----------
INSERT INTO "screening_report_versions" ("report_id","version","snapshot","published_by")
SELECT "id", 1, to_jsonb(r), coalesce("reviewed_by",'migration')
FROM "screening_reports" r WHERE "status" = 'published';--> statement-breakpoint
UPDATE "screening_reports" SET "version" = 1, "published_at" = coalesce("reviewed_at", now())
WHERE "status" = 'published';--> statement-breakpoint

-- ---------- Immutability for report versions ----------
CREATE OR REPLACE FUNCTION prevent_report_version_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'screening_report_versions is immutable';
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER screening_report_versions_immutable
BEFORE UPDATE OR DELETE ON "screening_report_versions"
FOR EACH ROW EXECUTE FUNCTION prevent_report_version_mutation();