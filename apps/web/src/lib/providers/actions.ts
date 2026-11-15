"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db, providers, ProviderRow } from "@sahihfolio/database";
import { uuidParamSchema } from "@sahihfolio/shared";

import { requireAdminRole } from "@/lib/auth/require-admin-role";
import { recordAuditLog } from "../audit/record-audit-log";

export async function getProviders(): Promise<ProviderRow[]> {
  return await db.select().from(providers);
}

export async function publishProvider(id: string) {
  const user = await requireAdminRole("admin");
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return {
      status: "error" as const,
      errors: { form: ["Invalid provider ID."] },
    };
  }

  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  if (!provider) {
    return {
      status: "error" as const,
      errors: { form: ["Provider not found."] },
    };
  }

  await db
    .update(providers)
    .set({ status: "published", updatedAt: new Date() })
    .where(eq(providers.id, parsedId.data.id));

  await recordAuditLog({
    actorId: user.id,
    action: "published provider",
    entityType: "provider",
    entityId: parsedId.data.id,
    changedFields: {
      status: { before: provider.status, after: "published" },
    },
  });

  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    message: "Provider published.",
  };
}

export async function unpublishProvider(id: string) {
  const user = await requireAdminRole("admin");
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return {
      status: "error" as const,
      errors: { form: ["Invalid provider ID."] },
    };
  }

  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  if (!provider) {
    return {
      status: "error" as const,
      errors: { form: ["Provider not found."] },
    };
  }

  await db
    .update(providers)
    .set({ status: "draft", updatedAt: new Date() })
    .where(eq(providers.id, parsedId.data.id));

  await recordAuditLog({
    actorId: user.id,
    action: "drafted provider",
    entityType: "provider",
    entityId: parsedId.data.id,
    changedFields: {
      status: { before: provider.status, after: "draft" },
    },
  });

  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    message: "Provider moved to draft.",
  };
}

export async function archiveProvider(id: string) {
  const user = await requireAdminRole("admin");
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return {
      status: "error" as const,
      errors: { form: ["Invalid provider ID."] },
    };
  }

  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  if (!provider) {
    return {
      status: "error" as const,
      errors: { form: ["Provider not found."] },
    };
  }

  await db
    .update(providers)
    .set({ status: "archived", updatedAt: new Date() })
    .where(eq(providers.id, parsedId.data.id));

  await recordAuditLog({
    actorId: user.id,
    action: "archived provider",
    entityType: "provider",
    entityId: parsedId.data.id,
    changedFields: {
      status: { before: provider.status, after: "archived" },
    },
  });

  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    message: "Provider archived.",
  };
}

export async function unarchiveProvider(id: string) {
  const user = await requireAdminRole("admin");
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return {
      status: "error" as const,
      errors: { form: ["Invalid provider ID."] },
    };
  }

  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  if (!provider) {
    return {
      status: "error" as const,
      errors: { form: ["Provider not found."] },
    };
  }

  await db
    .update(providers)
    .set({ status: "draft", updatedAt: new Date() })
    .where(eq(providers.id, parsedId.data.id));

  await recordAuditLog({
    actorId: user.id,
    action: "unarchived provider",
    entityType: "provider",
    entityId: parsedId.data.id,
    changedFields: {
      status: { before: "archived", after: "draft" },
    },
  });

  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    message: "Provider restored as draft.",
  };
}
