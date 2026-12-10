"use server";
import { db, securities, screeningReports } from "@sahihfolio/database";
import {
  createSecuritySchema,
  updateSecuritySchema,
  slugify,
} from "@sahihfolio/shared";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdminRole } from "../auth/require-admin-role";
import { recordAuditLog } from "../audit/record-audit-log";

export async function createSecurity(raw: unknown) {
  const actor = await requireAdminRole("editor");
  const input = createSecuritySchema.parse(raw);
  const slug = slugify(`${input.symbol}-${input.exchange}`);
  const [row] = await db
    .insert(securities)
    .values({ ...input, slug, status: "draft" })
    .returning();
  await recordAuditLog({
    actorId: actor.id,
    action: "security.create",
    entityType: "security",
    entityId: row.id,
    changedFields: { status: { before: undefined, after: "draft" } },
  });
  revalidatePath("/admin/securities");
  return row;
}

export async function updateSecurity(id: string, raw: unknown) {
  const actor = await requireAdminRole("editor");
  const patch = updateSecuritySchema.parse(raw);
  const [row] = await db
    .update(securities)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(securities.id, id))
    .returning();
  await recordAuditLog({
    actorId: actor.id,
    action: "security.update",
    entityType: "security",
    entityId: id,
    changedFields: { status: { before: row.status, after: patch.status } },
  });
  revalidatePath("/admin/securities");
  return row;
}

export async function setSecurityStatus(
  id: string,
  status: "draft" | "published" | "archived",
) {
  const actor = await requireAdminRole("admin");

  const [current] = await db
    .select()
    .from(securities)
    .where(eq(securities.id, id))
    .limit(1);
  if (!current) throw new Error("Security not found.");
  if (current.status === status) return current;

  if (status === "published") {
    const missing = (
      ["symbol", "name", "exchange", "countryCode", "assetType"] as const
    ).filter((k) => !current[k]);
    if (missing.length) {
      throw new Error(`Cannot publish: missing ${missing.join(", ")}.`);
    }
  }

  if (status === "archived") {
    const [live] = await db
      .select({ id: screeningReports.id })
      .from(screeningReports)
      .where(
        and(
          eq(screeningReports.securityId, id),
          eq(screeningReports.status, "published"),
        ),
      )
      .limit(1);
    if (live) {
      throw new Error(
        "Cannot archive: this security has a published report. Archive the report first.",
      );
    }
  }

  const [row] = await db
    .update(securities)
    .set({ status, updatedAt: new Date() })
    .where(eq(securities.id, id))
    .returning();

  await recordAuditLog({
    actorId: actor.id,
    action: `security.${status}`,
    entityType: "security",
    entityId: id,
    changedFields: { status: { before: current.status, after: status } },
  });

  revalidatePath("/admin/securities");
  revalidatePath(`/admin/securities/${id}/edit`);
  return row;
}
