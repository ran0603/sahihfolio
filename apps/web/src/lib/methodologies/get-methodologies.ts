import { db, screeningMethodologies as m } from "@sahihfolio/database";
import { and, asc, eq, ilike } from "drizzle-orm";

export async function listMethodologies(
  f: { q?: string; status?: "draft" | "published" | "archived" } = {},
) {
  return db
    .select()
    .from(m)
    .where(
      and(
        f.status ? eq(m.status, f.status) : undefined,
        f.q ? ilike(m.name, `%${f.q}%`) : undefined,
      ),
    )
    .orderBy(asc(m.name));
}

export async function getMethodology(id: string) {
  const [row] = await db.select().from(m).where(eq(m.id, id)).limit(1);
  return row ?? null;
}

export async function listPublishedMethodologies() {
  return db
    .select()
    .from(m)
    .where(eq(m.status, "published"))
    .orderBy(asc(m.name));
}
