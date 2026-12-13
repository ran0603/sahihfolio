ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DEFAULT 'unset'::text;--> statement-breakpoint
DROP TYPE "public"."product_interest";--> statement-breakpoint
CREATE TYPE "public"."product_interest" AS ENUM('all', 'unsure', 'unset', 'managed_portfolio', 'other', 'stocks', 'etfs', 'gold', 'mutual_funds', 'real_estate', 'sukuk', 'crypto', 'reits');--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DEFAULT 'unset'::"public"."product_interest";--> statement-breakpoint
ALTER TABLE "email_captures" ALTER COLUMN "product_interest" SET DATA TYPE "public"."product_interest" USING "product_interest"::"public"."product_interest";--> statement-breakpoint
ALTER TABLE "screening_methodologies" ALTER COLUMN "thresholds" SET DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "ratio_inputs" jsonb;--> statement-breakpoint
ALTER TABLE "screening_reports" ADD COLUMN "result_override_reason" text;