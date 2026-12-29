import { connection } from "next/server";
import { inArray, sql } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/lib/db";
import { lessons, profiles } from "@/lib/db/schema";
import { publishedProgramsQuery } from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";
import { LiveCatalog } from "./live-catalog";

export async function LiveCatalogServer({
  maxItems,
  seeAllHref,
}: {
  maxItems?: number;
  seeAllHref?: string;
} = {}) {
  await connection();

  if (!isDatabaseConfigured()) {
    return (
      <LiveCatalog
        initialPrograms={[]}
        sealedQuery={null}
        trainerNames={{}}
        lessonCounts={{}}
        maxItems={maxItems}
        seeAllHref={seeAllHref}
      />
    );
  }

  const query = publishedProgramsQuery();

  const [initialPrograms, sealedQuery, trainerRows, countRows] =
    await Promise.all([
      query,
      isRealtimeConfigured()
        ? getRealtime().seal({ query })
        : Promise.resolve(null),
      db
        .select({ id: profiles.id, display_name: profiles.display_name })
        .from(profiles)
        .where(inArray(profiles.role, ["trainer", "admin"])),
      db
        .select({
          program_id: lessons.program_id,
          count: sql<number>`count(*)::int`,
        })
        .from(lessons)
        .groupBy(lessons.program_id),
    ]);

  const trainerNames = Object.fromEntries(
    trainerRows.map((row) => [row.id, row.display_name])
  );
  const lessonCounts = Object.fromEntries(
    countRows.map((row) => [row.program_id, row.count])
  );

  return (
    <LiveCatalog
      initialPrograms={initialPrograms}
      sealedQuery={sealedQuery}
      trainerNames={trainerNames}
      lessonCounts={lessonCounts}
      maxItems={maxItems}
      seeAllHref={seeAllHref}
    />
  );
}
