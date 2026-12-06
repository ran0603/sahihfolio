"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db, providers, Provider } from "@sahihfolio/database";
import {
  ASSET_TYPES,
  AssetType,
  AuditLogChange,
  FeeKinds,
  ProviderFees,
  Source,
  uuidParamSchema,
} from "@sahihfolio/shared";

import { requireAdminRole } from "@/lib/auth/require-admin-role";
import { recordAuditLog } from "../audit/record-audit-log";

export async function findProvider(id: string) {
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return null;
  }

  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  return provider ?? null;
}

export async function getProviders(): Promise<Provider[]> {
  return await db.select().from(providers);
}

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function parseProviderFormData(formData: FormData) {
  const name = (formData.get("name") as string)?.trim() ?? "";
  const type = (formData.get("type") as string) ?? "";
  const slug = (formData.get("slug") as string)?.trim().toLowerCase() ?? "";
  const disclosureUrl = (formData.get("disclosureUrl") as string)?.trim() ?? "";
  const lastReviewedAtRaw = formData.get("lastReviewedAt") as string;
  const minimumInvestment =
    (formData.get("minimumInvestment") as string)?.trim() ?? "";

  let countries: string[] = [];
  let marketNames: string[] = [];
  let assetTypeNames: string[] = [];
  let pros: string[] = [];
  let cons: string[] = [];
  let accountRequirementTexts: string[] = [];

  try {
    countries = JSON.parse(formData.get("countries") as string) as string[];
  } catch {
    /* empty */
  }
  try {
    marketNames = JSON.parse(formData.get("markets") as string) as string[];
  } catch {
    /* empty */
  }
  try {
    assetTypeNames = JSON.parse(
      formData.get("assetTypes") as string,
    ) as string[];
  } catch {
    /* empty */
  }
  try {
    pros = JSON.parse(formData.get("pros") as string) as string[];
  } catch {
    /* empty */
  }
  try {
    cons = JSON.parse(formData.get("cons") as string) as string[];
  } catch {
    /* empty */
  }
  try {
    accountRequirementTexts = JSON.parse(
      formData.get("accountRequirements") as string,
    ) as string[];
  } catch {
    /* empty */
  }

  const screeningSupported = formData.get("screeningSupported") === "yes";
  const screeningMethodology =
    (formData.get("screeningMethodology") as string)?.trim() ?? "";
  const screeningSourceUrl =
    (formData.get("screeningSourceUrl") as string)?.trim() ?? "";
  const screeningNotes =
    (formData.get("screeningNotes") as string)?.trim() ?? "";

  let parsedFees: Array<{
    kind: FeeKinds;
    label: string;
    value: string;
    currency?: string;
    frequency?: ProviderFees["frequency"];
    conditions?: string;
    source?: Source;
  }> = [];

  try {
    const rawFees = formData.get("fees");
    if (typeof rawFees === "string") {
      parsedFees = JSON.parse(rawFees);
    }
  } catch {
    /* empty */
  }

  const fees: ProviderFees[] = parsedFees
    .filter((f) => f.value?.trim().length > 0)
    .map((f) => ({
      kind: f.kind,
      label: f.label?.trim() || f.kind,
      value: f.value.trim(),
      ...(f.currency?.trim() ? { currency: f.currency.trim() } : {}),
      frequency: f.frequency ?? "variable",
      ...(f.conditions?.trim() ? { conditions: f.conditions.trim() } : {}),
      source: {
        id: f.source?.id || crypto.randomUUID(),
        url: f.source?.url ?? "",
        label: f.source?.label ?? "",
        sourceType: f.source?.sourceType ?? "other",
        retrievedAt: f.source?.retrievedAt
          ? new Date(f.source.retrievedAt)
          : new Date(),
        ...(f.source?.confidence ? { confidence: f.source.confidence } : {}),
      },
    }));

  const markets = marketNames
    .filter((m) => m.trim().length > 0)
    .map((mName) => ({
      code: mName.toUpperCase().replace(/\s+/g, "_"),
      name: mName.trim(),
      access: "direct" as const,
    }));

  const validAssetTypeSet = new Set<string>(ASSET_TYPES);
  const assetTypes = assetTypeNames
    .map((a) => a.trim().toLowerCase())
    .filter((a): a is AssetType => validAssetTypeSet.has(a))
    .map((a) => ({
      type: a,
      supported: true,
    }));

  const accountRequirements = accountRequirementTexts
    .filter((r) => r.trim().length > 0)
    .map((r) => ({
      requirement: r.trim(),
      category: "documentation" as const,
      mandatory: true,
      source: {
        id: crypto.randomUUID(),
        url: "",
        label: "",
        sourceType: "other",
        retrievedAt: new Date(),
      } as Source,
    }));

  const halalScreening = {
    supported: screeningSupported,
    methodology: screeningMethodology || undefined,
    notes: screeningNotes || undefined,
    sourceUrl: screeningSourceUrl || undefined,
  };

  return {
    name,
    type,
    slug,
    disclosureUrl,
    lastReviewedAtRaw,
    minimumInvestment,
    countries,
    markets,
    assetTypes,
    fees,
    accountRequirements,
    halalScreening,
    pros: pros.filter((p) => p.trim().length > 0),
    cons: cons.filter((c) => c.trim().length > 0),
  };
}

export async function createProvider(_prev: unknown, formData: FormData) {
  const user = await requireAdminRole("editor");
  const parsed = parseProviderFormData(formData);

  const errors: Record<string, string[]> = {};

  if (!parsed.name) {
    errors.name = ["Enter the provider's name."];
  } else if (parsed.name.length > 80) {
    errors.name = ["Keep the name to 80 characters."];
  }

  if (!parsed.type) {
    errors.type = ["Choose a type."];
  }

  if (!parsed.slug) {
    errors.slug = ["Enter a slug."];
  } else if (!SLUG_REGEX.test(parsed.slug)) {
    errors.slug = ["Use lowercase letters, numbers and single hyphens."];
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error" as const, errors };
  }

  const [existingSlug] = await db
    .select({ id: providers.id, name: providers.name })
    .from(providers)
    .where(eq(providers.slug, parsed.slug))
    .limit(1);

  if (existingSlug) {
    return {
      status: "error" as const,
      errors: {
        slug: [`“${parsed.slug}” is already used by ${existingSlug.name}.`],
      },
    };
  }

  const lastReviewedAt = parsed.lastReviewedAtRaw
    ? new Date(parsed.lastReviewedAtRaw)
    : new Date();

  const [created] = await db
    .insert(providers)
    .values({
      name: parsed.name,
      slug: parsed.slug,
      type: parsed.type as Provider["type"],
      disclosureUrl: parsed.disclosureUrl,
      lastReviewedAt,
      countries: parsed.countries,
      markets: parsed.markets,
      assetTypes: parsed.assetTypes,
      fees: parsed.fees,
      accountRequirements: parsed.accountRequirements,
      halalScreening: parsed.halalScreening,
      minimumInvestment: parsed.minimumInvestment || null,
      pros: parsed.pros,
      cons: parsed.cons,
      status: "draft",
      reviewStatus: "draft",
    })
    .returning({
      id: providers.id,
      name: providers.name,
      slug: providers.slug,
    });

  await recordAuditLog({
    actorId: user.id,
    action: "created provider",
    entityType: "provider",
    entityId: created.id,
    changedFields: {
      name: { before: undefined, after: created.name },
      slug: { before: undefined, after: created.slug },
    },
  });

  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    provider: created,
    message: "Provider created.",
  };
}

export async function updateProvider(_prev: unknown, formData: FormData) {
  const user = await requireAdminRole("editor");

  const id = formData.get("id") as string;
  const parsedId = uuidParamSchema.safeParse({ id });

  if (!parsedId.success) {
    return {
      status: "error" as const,
      errors: { form: ["Invalid provider ID."] },
    };
  }

  const [existing] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, parsedId.data.id))
    .limit(1);

  if (!existing) {
    return {
      status: "error" as const,
      errors: { form: ["Provider not found."] },
    };
  }

  if (existing.status === "archived") {
    return {
      status: "error" as const,
      errors: { form: ["Archived providers cannot be edited."] },
    };
  }

  const parsed = parseProviderFormData(formData);

  // Simple validation
  const errors: Record<string, string[]> = {};

  if (!parsed.name) {
    errors.name = ["Enter the provider's name."];
  } else if (parsed.name.length > 80) {
    errors.name = ["Keep the name to 80 characters."];
  }

  if (!parsed.type) {
    errors.type = ["Choose a type."];
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error" as const, errors };
  }

  const lastReviewedAt = parsed.lastReviewedAtRaw
    ? new Date(parsed.lastReviewedAtRaw)
    : existing.lastReviewedAt;

  const updateData: Partial<Provider> = {
    name: parsed.name,
    type: parsed.type as Provider["type"],
    disclosureUrl: parsed.disclosureUrl,
    lastReviewedAt,
    countries: parsed.countries,
    markets: parsed.markets,
    assetTypes: parsed.assetTypes,
    fees: parsed.fees,
    accountRequirements: parsed.accountRequirements,
    halalScreening: parsed.halalScreening,
    minimumInvestment: parsed.minimumInvestment || undefined,
    pros: parsed.pros,
    cons: parsed.cons,
    updatedAt: new Date(),
  };

  // Keep slug only editable while draft
  if (existing.status === "draft" && parsed.slug) {
    updateData.slug = parsed.slug;
  }

  // Determine changed fields for audit log
  const changedFields: Record<string, AuditLogChange> = {};
  if (existing.name !== parsed.name)
    changedFields.name = { before: existing.name, after: parsed.name };
  if (existing.type !== parsed.type)
    changedFields.type = { before: existing.type, after: parsed.type };

  await db
    .update(providers)
    .set(updateData)
    .where(eq(providers.id, parsedId.data.id));

  await recordAuditLog({
    actorId: user.id,
    action: "edited provider",
    entityType: "provider",
    entityId: parsedId.data.id,
    changedFields,
  });

  revalidatePath(`/admin/providers/${parsedId.data.id}/edit`);
  revalidatePath("/admin/providers");

  return {
    status: "success" as const,
    message: "Provider saved.",
  };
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
