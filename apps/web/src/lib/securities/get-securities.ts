import { db, securities } from "@sahihfolio/database";
import { eq } from "drizzle-orm";

export async function getSecurity(id: string) {
  const [row] = await db
    .select()
    .from(securities)
    .where(eq(securities.id, id))
    .limit(1);
  return row ?? null;
}
