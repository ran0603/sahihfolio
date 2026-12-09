"use server";
import {
  db,
  screeningMethodologies as m,
  screeningReports as r,
} from "@sahihfolio/database";
import {
  createMethodologySchema,
  updateMethodologySchema,
  slugify,
} from "@sahihfolio/shared";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdminRole } from "../auth/require-admin-role";
import { recordAuditLog } from "../audit/record-audit-log";

const PATH = "/admin/methodologies";

export async function createMethodology(raw: unknown) {
  const actor = await requireAdminRole("editor");
  const input = createMethodologySchema.parse(raw);
  const slug = input.slug ?? slugify(input.name);
  try {
    const [row] = await db
      .insert(m)
      .values({ ...input, slug, status: "draft" })
      .returning();
    await recordAuditLog({
      actorId: actor.id,
      action: "methodology.create",
      entityType: "methodology",
      entityId: row.id,
      changedFields: {
        slug: { before: undefined, after: input.slug },
        name: { before: undefined, after: input.name },
        description: { before: undefined, after: input.description },
        businessActivityRules: {
          before: undefined,
          after: input.businessActivityRules,
        },
        financialRatioRules: {
          before: undefined,
          after: input.financialRatioRules,
        },
        thresholds: { before: undefined, after: input.thresholds },
        sourceUrl: { before: undefined, after: input.sourceUrl },
        lastReviewedAt: { before: undefined, after: input.lastReviewedAt },
        status: { before: undefined, after: input.status },
      },
    });
    revalidatePath(PATH);
    return row;
  } catch (e: any) {
    if (e?.code === "23505") throw new Error(`Slug "${slug}" already exists.`);
    throw e;
  }
}

export async function updateMethodology(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  const patch = updateMethodologySchema.parse(raw);
  delete (patch as any).slug; // keep slug stable once created

  const [current] = await db.select().from(m).where(eq(m.id, id)).limit(1);
  if (!current) throw new Error("Methodology not found.");

  const rulesChanged = [
    "businessActivityRules",
    "financialRatioRules",
    "thresholds",
  ].some(
    (k) =>
      k in patch &&
      JSON.stringify((patch as any)[k]) !== JSON.stringify((current as any)[k]),
  );

  if (current.status === "published" && rulesChanged) {
    const [live] = await db
      .select({ id: r.id })
      .from(r)
      .where(and(eq(r.methodologyId, id), eq(r.status, "published")))
      .limit(1);
    if (live) {
      throw new Error(
        "Published reports use this methodology. Duplicate it as a new version instead of editing its rules.",
      );
    }
  }

  const [row] = await db
    .update(m)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(m.id, id))
    .returning();
  await recordAuditLog({
    actorId: actor.id,
    action: "methodology.update",
    entityType: "methodology",
    entityId: id,
    changedFields: {
      name: { before: current.name, after: patch.name },
      description: { before: current.description, after: patch.description },
      businessActivityRules: {
        before: current.businessActivityRules,
        after: patch.businessActivityRules,
      },
      financialRatioRules: {
        before: current.financialRatioRules,
        after: patch.financialRatioRules,
      },
      thresholds: { before: current.thresholds, after: patch.thresholds },
      sourceUrl: { before: current.sourceUrl, after: patch.sourceUrl },
      lastReviewedAt: {
        before: current.lastReviewedAt,
        after: patch.lastReviewedAt,
      },
      status: { before: current.status, after: patch.status },
    },
  });
  revalidatePath(PATH);
  return row;
}

export async function setMethodologyStatus(
  id: string,
  status: "draft" | "published" | "archived",
) {
  const actor = await requireAdminRole("admin");
  const [current] = await db.select().from(m).where(eq(m.id, id)).limit(1);
  if (!current) throw new Error("Methodology not found.");
  if (current.status === status) return current;

  if (status === "published") {
    if (!current.sourceUrl || !current.lastReviewedAt) {
      throw new Error("Cannot publish without a source URL and review date.");
    }
    if (!Array.isArray(current.thresholds) || current.thresholds.length === 0) {
      throw new Error("Cannot publish without at least one threshold.");
    }
  }

  if (status === "archived") {
    const [live] = await db
      .select({ id: r.id })
      .from(r)
      .where(and(eq(r.methodologyId, id), eq(r.status, "published")))
      .limit(1);
    if (live)
      throw new Error(
        "Cannot archive: published reports use this methodology.",
      );
  }

  const [row] = await db
    .update(m)
    .set({ status, updatedAt: new Date() })
    .where(eq(m.id, id))
    .returning();
  await recordAuditLog({
    actorId: actor.id,
    action: `methodology.${status}`,
    entityType: "methodology",
    entityId: id,
    changedFields: { status: { before: current.status, after: status } },
  });
  revalidatePath(PATH);
  return row;
}

export async function duplicateMethodology(id: string) {
  const actor = await requireAdminRole("editor");
  const [src] = await db.select().from(m).where(eq(m.id, id)).limit(1);
  if (!src) throw new Error("Methodology not found.");
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = src as any;
  const [row] = await db
    .insert(m)
    .values({
      ...rest,
      name: `${src.name} (copy)`,
      slug: `${src.slug}-v${Date.now().toString(36)}`,
      status: "draft",
    })
    .returning();
  await recordAuditLog({
    actorId: actor.id,
    action: "methodology.duplicate",
    entityType: "methodology",
    entityId: row.id,
    changedFields: { id: { before: id, after: row.id } },
  });
  revalidatePath(PATH);
  return row;
}
