"use server";

import {
  auditLogs,
  db,
  screeningReports as r,
  screeningReportVersions,
  securities,
  screeningMethodologies as m,
  user,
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
  ScreeningReport,
  SecuritySummary,
  MethodologySummary,
} from "@sahihfolio/shared";
import { and, desc, eq, ne } from "drizzle-orm";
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

export async function saveReportRatios(
  id: string,
  raw: unknown,
  overrideRaw?: unknown,
) {
  const actor = await requireAdminRole("editor");
  const draft = await loadDraft(id);
  const inputs = ratioInputsSchema.parse(raw);
  const override = overrideRaw ? resultOverrideSchema.parse(overrideRaw) : null;
  const [meth] = await db
    .select()
    .from(m)
    .where(eq(m.id, draft.methodologyId))
    .limit(1);

  const {
    results,
    result: proposed,
    problems,
  } = calculateRatios(inputs, meth.thresholds as any);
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
      resultOverrideReason: {
        before: previousRatios.resultOverrideReason,
        after: override?.reason ?? null,
      },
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
  await db
    .update(r)
    .set({ reviewedBy, reviewedAt, updatedAt: new Date() })
    .where(eq(r.id, id));
  await recordAuditLog({
    actorId: actor.id,
    action: "report.update.review",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      reviewedBy: { before: previousReview.reviewedBy, after: reviewedBy },
      reviewedAt: { before: previousReview.reviewedAt, after: reviewedAt },
    },
  });
}

export async function publishReport(id: string) {
  const actor = await requireAdminRole("admin");
  const draft = await loadDraft(id);
  if (!draft.reviewedBy || !draft.reviewedAt) {
    throw new Error(
      "A reviewer and review date are required before publishing.",
    );
  }

  const now = new Date();
  await db
    .update(r)
    .set({ status: "superseded", updatedAt: now })
    .where(
      and(
        eq(r.securityId, draft.securityId),
        eq(r.methodologyId, draft.methodologyId),
        eq(r.status, "published"),
        ne(r.id, id),
      ),
    );

  const [published] = await db
    .update(r)
    .set({
      status: "published",
      publishedAt: now,
      updatedAt: now,
    })
    .where(eq(r.id, id))
    .returning();

  await recordAuditLog({
    actorId: actor.id,
    action: "report.publish",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      status: { before: draft.status, after: "published" },
      publishedAt: { before: draft.publishedAt, after: now },
    },
  });

  revalidatePath("/admin/screening-reports");
  revalidatePath(`/admin/screening-reports/${id}`);
  return published;
}

export async function archiveReport(id: string, reason?: string) {
  const actor = await requireAdminRole("admin");
  const [existing] = await db.select().from(r).where(eq(r.id, id)).limit(1);
  if (!existing) throw new Error("Report not found.");
  if (existing.status === "archived") {
    throw new Error("Report is already archived.");
  }

  const now = new Date();
  const [archived] = await db
    .update(r)
    .set({
      status: "archived",
      updatedAt: now,
    })
    .where(eq(r.id, id))
    .returning();

  await recordAuditLog({
    actorId: actor.id,
    action: "report.archive",
    entityType: "screening_report",
    entityId: id,
    changedFields: {
      status: { before: existing.status, after: "archived" },
      ...(reason ? { reason: { before: undefined, after: reason } } : {}),
    },
  });

  revalidatePath("/admin/screening-reports");
  revalidatePath(`/admin/screening-reports/${id}`);
  return archived;
}

export async function duplicateReportAsNewVersion(id: string) {
  const actor = await requireAdminRole("editor");
  const [source] = await db.select().from(r).where(eq(r.id, id)).limit(1);
  if (!source) throw new Error("Report not found.");

  const [latest] = await db
    .select({ version: r.version })
    .from(r)
    .where(
      and(
        eq(r.securityId, source.securityId),
        eq(r.methodologyId, source.methodologyId),
      ),
    )
    .orderBy(desc(r.version))
    .limit(1);

  const nextVersion = (latest?.version ?? source.version) + 1;
  const publicId = `${source.publicId}-v${nextVersion}-${nanoid(4)}`.slice(
    0,
    80,
  );

  const [created] = await db
    .insert(r)
    .values({
      securityId: source.securityId,
      methodologyId: source.methodologyId,
      publicId,
      version: nextVersion,
      status: "draft",
      result: source.result,
      summaryExplanation: source.summaryExplanation,
      dataPeriod: source.dataPeriod,
      businessActivity: source.businessActivity,
      financialRatios: source.financialRatios,
      ratioInputs: source.ratioInputs,
      sources: source.sources,
      limitations: source.limitations,
      editorialNotes: source.editorialNotes,
      resultOverrideReason: source.resultOverrideReason,
    })
    .returning();

  await recordAuditLog({
    actorId: actor.id,
    action: "report.duplicate_version",
    entityType: "screening_report",
    entityId: created.id,
    changedFields: {
      sourceReportId: { before: undefined, after: id },
      version: { before: source.version, after: nextVersion },
    },
  });

  revalidatePath("/admin/screening-reports");
  return created;
}

export async function getPublicPublishedReport(
  publicId: string,
): Promise<ScreeningReport> {
  const [row] = await db
    .select()
    .from(r)
    .where(eq(r.publicId, publicId))
    .innerJoin(m, eq(r.methodologyId, m.id))
    .innerJoin(securities, eq(r.securityId, securities.id))
    .limit(1);

  if (!row) {
    throw new Error(`Published report not found: ${publicId}`);
  }

  return {
    ...row["screening_reports"],
    security: row["securities"],
    methodology: row["screening_methodologies"],
  } as ScreeningReport;
}

export async function getPublicPublishedReports() {
  const rows = await db
    .select()
    .from(r)
    .where(eq(r.status, "published"))
    .innerJoin(m, eq(r.methodologyId, m.id))
    .innerJoin(securities, eq(r.securityId, securities.id));

  return rows.map((row) => ({
    ...row["screening_reports"],
    security: row["securities"],
    methodology: row["screening_methodologies"],
  })) as ScreeningReport[];
}

export async function getReportVersions(
  securityId: string,
  methodologyId: string,
) {
  await requireAdminRole("viewer");
  return db
    .select({
      id: r.id,
      publicId: r.publicId,
      version: r.version,
      status: r.status,
      result: r.result,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt,
      publishedAt: r.publishedAt,
      updatedAt: r.updatedAt,
    })
    .from(r)
    .where(
      and(eq(r.securityId, securityId), eq(r.methodologyId, methodologyId)),
    )
    .orderBy(desc(r.version));
}

export async function getPublicReportVersions(reportId: string) {
  return db
    .select({
      id: screeningReportVersions.id,
      version: screeningReportVersions.version,
      snapshot: screeningReportVersions.snapshot,
      createdAt: screeningReportVersions.createdAt,
    })
    .from(screeningReportVersions)
    .where(eq(screeningReportVersions.reportId, reportId))
    .orderBy(desc(screeningReportVersions.version));
}

const UPDATE_REQUEST_WINDOW_MS = 15 * 60 * 1000;
const UPDATE_REQUEST_MAX_PER_WINDOW = 5;
const updateRequestTimestamps = new Map<string, number[]>();

export async function submitReportUpdateRequest(input: {
  publicId: string;
  reason: string;
  note?: string;
}) {
  const reason = input.reason.trim();
  const note = input.note?.trim() ?? "";

  if (!reason) {
    throw new Error("Reason is required.");
  }
  if (note.length > 500) {
    throw new Error("Note must be 500 characters or fewer.");
  }

  const now = Date.now();
  const recent = (updateRequestTimestamps.get(input.publicId) ?? []).filter(
    (ts) => now - ts < UPDATE_REQUEST_WINDOW_MS,
  );
  if (recent.length >= UPDATE_REQUEST_MAX_PER_WINDOW) {
    throw new Error(
      "Too many update requests for this report. Please try again later.",
    );
  }
  recent.push(now);
  updateRequestTimestamps.set(input.publicId, recent);

  await recordAuditLog({
    actorId: "public",
    action: "report.update_requested",
    entityType: "screening_report",
    entityId: input.publicId,
    changedFields: {
      reason: { before: undefined, after: reason },
      ...(note ? { note: { before: undefined, after: note } } : {}),
    },
  });

  return { ok: true };
}

export async function saveReportByEmail(input: {
  publicId: string;
  email: string;
}) {
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Valid email address is required.");
  }

  await recordAuditLog({
    actorId: "public",
    action: "report.save_requested",
    entityType: "screening_report",
    entityId: input.publicId,
    changedFields: {
      email: { before: undefined, after: email },
    },
  });

  return { ok: true };
}

export async function trackReportShare(input: {
  publicId: string;
  channel: "copy_link" | "share_summary";
}) {
  await recordAuditLog({
    actorId: "public",
    action: "report.shared",
    entityType: "screening_report",
    entityId: input.publicId,
    changedFields: {
      channel: { before: undefined, after: input.channel },
    },
  });

  return { ok: true };
}

const SECURITY_REQUEST_WINDOW_MS = 15 * 60 * 1000;
const SECURITY_REQUEST_MAX_PER_WINDOW = 5;
const securityRequestTimestamps: number[] = [];

export async function submitSecurityRequest(input: {
  query: string;
  email?: string;
}) {
  const query = input.query.trim();
  const email = input.email?.trim() ?? "";

  if (!query) {
    throw new Error("Ticker, name, or ISIN is required.");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  const now = Date.now();
  while (
    securityRequestTimestamps.length > 0 &&
    now - securityRequestTimestamps[0]! >= SECURITY_REQUEST_WINDOW_MS
  ) {
    securityRequestTimestamps.shift();
  }
  if (securityRequestTimestamps.length >= SECURITY_REQUEST_MAX_PER_WINDOW) {
    throw new Error("RATE_LIMITED");
  }
  securityRequestTimestamps.push(now);

  await recordAuditLog({
    actorId: "public",
    action: "security.requested",
    entityType: "security",
    entityId: query,
    changedFields: {
      query: { before: undefined, after: query },
      ...(email ? { email: { before: undefined, after: email } } : {}),
    },
  });

  return { ok: true };
}

export async function getReportUpdateRequests() {
  await requireAdminRole("viewer");
  return db
    .select({
      id: auditLogs.id,
      publicId: auditLogs.entityId,
      changedFields: auditLogs.changedFields,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(eq(auditLogs.action, "report.update_requested"))
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);
}

export async function getReportAuditEvents(reportId: string) {
  await requireAdminRole("viewer");
  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      changedFields: auditLogs.changedFields,
      createdAt: auditLogs.createdAt,
      actorName: user.name,
      actorEmail: user.email,
    })
    .from(auditLogs)
    .leftJoin(user, eq(auditLogs.actorId, user.id))
    .where(
      and(
        eq(auditLogs.entityType, "screening_report"),
        eq(auditLogs.entityId, reportId),
      ),
    )
    .orderBy(desc(auditLogs.createdAt));
}
