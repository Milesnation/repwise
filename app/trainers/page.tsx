import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { TrainersDirectory } from "@/components/trainers/trainers-directory";
import { getCurrentSession } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { profiles, programs } from "@/lib/db/schema";
import type { TrainerPublicProfile } from "@/lib/types";

export const metadata: Metadata = {
  title: "Personal Trainers — Repwise",
  description:
    "Browse verified Repwise personal trainers, book 60-minute 1-on-1 video coaching sessions, and start direct coach chat.",
};

async function TrainersDirectoryLoader() {
  await connection();

  const [trainerRows, countRows, session] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(eq(profiles.role, "trainer"))
      .orderBy(desc(profiles.created_at)),
    db
      .select({
        trainer_id: programs.trainer_id,
        count: sql<number>`count(*)::int`,
      })
      .from(programs)
      .where(eq(programs.published, true))
      .groupBy(programs.trainer_id),
    getCurrentSession(),
  ]);

  const countMap = new Map(countRows.map((r) => [r.trainer_id, r.count]));

  const trainers: TrainerPublicProfile[] = trainerRows.map((t) => ({
    id: t.id,
    role: t.role,
    display_name: t.display_name,
    email: t.email,
    avatar_url: t.avatar_url,
    headline: t.headline,
    specialty: t.specialty || "Personal Training",
    bio: t.bio,
    session_rate_cents: t.session_rate_cents > 0 ? t.session_rate_cents : 9500,
    location: t.location || "Remote · Live Video",
    credentials: t.credentials ?? [],
    response_time: t.response_time,
    programs_count: countMap.get(t.id) ?? 0,
  }));

  return (
    <TrainersDirectory
      trainers={trainers}
      currentUserId={session?.user.id ?? null}
    />
  );
}

export default function TrainersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-12">
          <div className="h-12 w-64 animate-pulse rounded-full bg-black/8 dark:bg-white/10" />
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-[28px] bg-black/5 dark:bg-white/5"
              />
            ))}
          </div>
        </div>
      }
    >
      <TrainersDirectoryLoader />
    </Suspense>
  );
}
