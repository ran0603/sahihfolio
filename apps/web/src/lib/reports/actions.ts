"use server";

import {
  db,
  screeningReports as r,
  securities,
  screeningMethodologies as m,
} from "@sahihfolio/database";
import {
  createReportDraftSchema,
  dataPeriodSchema,
  businessActivitySchema,
  ratioInputsSchema,
  sourceSchema,
  calculateRatios,
  DEFAULT_LIMITATIONS,
  sourcesSchema,
  resultOverrideSchema,
  reviewSchema,
} from "@sahihfolio/shared";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { requireAdminRole } from "../auth/require-admin-role";
import { recordAuditLog } from "../audit/record-audit-log";

async function loadDraft(id: string) {
  const [row] = await db.select().from(r).where(eq(r.id, id)).limit(1);
  if (!row) throw new Error("Report not found.");
  if (row.status !== "draft")
    throw new Error("Only draft reports can be edited here.");
  return row;
}

export async function createReportDraft(raw: unknown) {
  const actor = await requireAdminRole("editor");
  const { securityId, methodologyId } = createReportDraftSchema.parse(raw);

  const [[sec], [meth]] = await Promise.all([
    db.select().from(securities).where(eq(securities.id, securityId)).limit(1),
    db.select().from(m).where(eq(m.id, methodologyId)).limit(1),
  ]);
  if (!sec || sec.status === "archived")
    throw new Error("Choose an active security.");
  if (!meth || meth.status !== "published")
    throw new Error("Choose a published methodology.");

  const publicId = `${sec.slug}-${meth.slug}-${nanoid(6)}`.toLowerCase();
  const [row] = await db
    .insert(r)
    .values({
      securityId,
      methodologyId,
      publicId,
      version: 1,
      status: "draft",
      result: "under_review",
      summaryExplanation: "",
      dataPeriod: { label: "" },
      businessActivity: { summary: "", nonPermissibleActivities: [] },
      financialRatios: [],
      sources: [],
      limitations: DEFAULT_LIMITATIONS,
    })
    .returning();

  await recordAuditLog({
    actorId: actor.id,
    action: "report.create",
    entityType: "screening_report",
    entityId: row.id,
    changedFields: {
      securityId: { before: undefined, after: securityId },
      methodologyId: { before: undefined, after: methodologyId },
    },
  });
  revalidatePath("/admin/screening-reports");
  return row;
}

export async function saveReportPeriod(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  await loadDraft(id);
  const dataPeriod = dataPeriodSchema.parse(raw);
  const [previousPeriod] = await db
    .select()
    .from(r)
    .where(eq(r.id, id))
    .limit(1);
  await db
    .update(r)
    .set({ dataPeriod, updatedAt: new Date() })
    .where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id,
    action: "report.update.period",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      dataPeriod: { before: previousPeriod.dataPeriod, after: dataPeriod },
    },
  });
}

export async function saveReportBusinessActivity(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  await loadDraft(id);
  const businessActivity = businessActivitySchema.parse(raw);
  const [previousActivity] = await db
    .select()
    .from(r)
    .where(eq(r.id, id))
    .limit(1);
  await db
    .update(r)
    .set({ businessActivity, updatedAt: new Date() })
    .where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id,
    action: "report.update.activity",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      businessActivity: {
        before: previousActivity.businessActivity,
        after: businessActivity,
      },
    },
  });
}

export async function saveReportRatios(id: string, raw: unknown, overrideRaw?: unknown) {
  const actor = await requireAdminRole("editor");
  const draft = await loadDraft(id);
  const inputs = ratioInputsSchema.parse(raw);
  const override = overrideRaw ? resultOverrideSchema.parse(overrideRaw) : null;
  const [meth] = await db
    .select()
    .from(m)
    .where(eq(m.id, draft.methodologyId))
    .limit(1);

  const { results, result: proposed, problems } = calculateRatios(inputs, meth.thresholds as any);
  const result = override?.result ?? proposed;

  const [previousRatios] = await db
    .select()
    .from(r)
    .where(eq(r.id, id))
    .limit(1);
  await db
    .update(r)
    .set({
      financialRatios: results,
      ratioInputs: inputs,
      result,
      resultOverrideReason: override?.reason ?? null,
      updatedAt: new Date(),
    })
    .where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id,
    action: "report.update.ratios",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      finacialRatios: {
        before: previousRatios.financialRatios,
        after: results,
      },
      ratioInputs: {
        before: JSON.stringify(previousRatios.ratioInputs),
        after: JSON.stringify(inputs),
      },
      result: { before: previousRatios.result, after: result },
      resultOverrideReason: { before: previousRatios.resultOverrideReason, after: override?.reason ?? null },
    },
  });
  return { results, proposed, result, problems };
}

export async function saveReportSources(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  await loadDraft(id);
  const sources = sourcesSchema.parse(raw);
  const [previousSources] = await db
    .select()
    .from(r)
    .where(eq(r.id, id))
    .limit(1);
  await db
    .update(r)
    .set({ sources, updatedAt: new Date() })
    .where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id,
    action: "report.update.sources",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      sources: {
        before: JSON.stringify(previousSources.sources),
        after: JSON.stringify(sources),
      },
    },
  });
}

export async function saveReportReview(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  await loadDraft(id);
  const { reviewedBy, reviewedAt } = reviewSchema.parse(raw);
  const [previousReview] = await db
    .select()
    .from(r)
    .where(eq(r.id, id))
    .limit(1);
  await db.update(r).set({ reviewedBy, reviewedAt, updatedAt: new Date() }).where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id, action: "report.update.review", entityType: "screening_report", entityId: id,
    changedFields: {
      reviewedBy: { before: previousReview.reviewedBy, after: reviewedBy },
      reviewedAt: { before: previousReview.reviewedAt, after: reviewedAt }
    },
  });
}
