import { db, securities } from "@sahihfolio/database";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";

export type SecurityFilters = {
  q?: string;
  status?: "draft" | "published" | "archived";
  assetType?: "stock" | "etf" | "reit" | "sukuk";
  exchange?: string;
  page?: number;
  pageSize?: number;
};

export async function listSecurities(f: SecurityFilters = {}) {
  const pageSize = Math.min(f.pageSize ?? 25, 100);
  const offset = ((f.page ?? 1) - 1) * pageSize;

  const where = and(
    f.status ? eq(securities.status, f.status) : undefined,
    f.assetType ? eq(securities.assetType, f.assetType) : undefined,
    f.exchange ? eq(securities.exchange, f.exchange) : undefined,
    f.q
      ? or(
          ilike(securities.symbol, `${f.q}%`),
          ilike(securities.name, `%${f.q}%`),
          ilike(securities.isin, `${f.q}%`),
        )
      : undefined,
  );

  const [rows, [{ count }]] = await Promise.all([
    db
      .select()
      .from(securities)
      .where(where)
      .orderBy(desc(securities.updatedAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(securities)
      .where(where),
  ]);

  return { rows, total: count, page: f.page ?? 1, pageSize };
}
