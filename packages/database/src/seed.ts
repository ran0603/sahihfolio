import { db } from "./node-client";
import { countries, screeningReports, user } from "./schema";
import { SourceInput } from "@sahihfolio/shared";

type CountryInsert = typeof countries.$inferInsert;

const REVIEWED_AT = new Date("2026-10-15T00:00:00Z");
const RETRIEVED_AT = new Date("2026-10-15T00:00:00Z");

function source(
  label: string,
  url: string,
  sourceType: SourceInput["sourceType"] = "official",
) {
  return {
    id: crypto.randomUUID(),
    label,
    url,
    sourceType,
    retrievedAt: RETRIEVED_AT,
    confidence: "high",
  } as SourceInput;
}

export async function seed() {
  console.log("🌱 Seeding Sahihfolio database...");

  await db
    .insert(user)
    .values([
      {
        email: "admin@sahihfolio.com",
        name: "Sahihfolio Review Team",
        role: "admin",
      },
    ])
    .onConflictDoNothing();

  console.log("✅ Sahihfolio database seeded successfully!");
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((error: unknown) => {
      console.error("❌ Seed failed:", error);

      const cause = (error as { cause?: unknown })?.cause;
      if (cause) {
        console.error("Underlying database error:", cause);
      }

      process.exit(1);
    });
}
