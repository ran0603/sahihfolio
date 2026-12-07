import { asc, desc, inArray } from "drizzle-orm";
import { db } from "@sahihfolio/database";
import { providers } from "@sahihfolio/database/schema";
import type { ProviderType } from "@sahihfolio/shared";

export interface ReferralRegisterProvider {
  id: string;
  slug: string;
  name: string;
  type: ProviderType;
  isAffiliated: boolean;
  status: string;
  since: string;
  updatedAt: string;
}

export async function getReferralRegisterProviders(): Promise<
  ReferralRegisterProvider[]
> {
  const rows = await db
    .select({
      id: providers.id,
      slug: providers.slug,
      name: providers.name,
      type: providers.type,
      isAffiliated: providers.isAffiliated,
      status: providers.status,
      createdAt: providers.createdAt,
      updatedAt: providers.updatedAt,
    })
    .from(providers)
    .where(inArray(providers.status, ["published", "archived"]))
    .orderBy(desc(providers.isAffiliated), asc(providers.name));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    isAffiliated: row.isAffiliated,
    status: row.status,
    since: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}
