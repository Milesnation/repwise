import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { LiveTrainerDashboard } from "@/components/trainer/live-trainer-dashboard";
import { isAdminAccount } from "@/lib/auth/admin";
import { requireProfile } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  lesson_progress,
  lessons,
  profiles,
  programs,
} from "@/lib/db/schema";
import {
  trainerBookingsQuery,
  trainerEnrollmentsQuery,
  trainerPaymentsQuery,
} from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";

async function TrainerDashboardServer() {
  await connection();
  const { user, profile } = await requireProfile();

  const isAdmin = isAdminAccount({
    email: user.email,
    role: profile.role,
  });

  if (profile.role !== "trainer" && !isAdmin) {
    redirect("/dashboard/client");
  }

  const paymentsQ = trainerPaymentsQuery(profile.id);
  const bookingsQ = trainerBookingsQuery(profile.id);
  const enrollmentsQ = trainerEnrollmentsQuery(profile.id);

  const realtimeEnabled = isRealtimeConfigured();
  const rt = realtimeEnabled ? getRealtime() : null;

  const [
    initialPayments,
    initialBookings,
    initialEnrollments,
    sealedPayments,
    sealedBookings,
    sealedEnrollments,
    trainerPrograms,
    lessonCountRows,
  ] = await Promise.all([
    paymentsQ,
    bookingsQ,
    enrollmentsQ,
    rt ? rt.seal({ query: paymentsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: bookingsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: enrollmentsQ }) : Promise.resolve(null),
    db
      .select()
      .from(programs)
      .where(eq(programs.trainer_id, profile.id))
      .orderBy(desc(programs.created_at)),
    db
      .select({
        program_id: lessons.program_id,
        count: sql<number>`count(*)::int`,
      })
      .from(lessons)
      .groupBy(lessons.program_id),
  ]);

  const referencedClientIds = Array.from(
    new Set([
      ...initialPayments.map((p) => p.payer_id),
      ...initialBookings.map((b) => b.client_id),
      ...initialEnrollments.map((e) => e.client_id),
    ])
  );

  const programIds = trainerPrograms.map((p) => p.id);

  const [clientProfiles, progressRows] = await Promise.all([
    referencedClientIds.length > 0
      ? db
          .select({
            id: profiles.id,
            display_name: profiles.display_name,
            email: profiles.email,
            avatar_url: profiles.avatar_url,
          })
          .from(profiles)
          .where(inArray(profiles.id, referencedClientIds))
      : Promise.resolve([]),
    programIds.length > 0
      ? db
          .select({
            client_id: lesson_progress.client_id,
            program_id: lesson_progress.program_id,
            completed_count: sql<number>`count(*)::int`,
          })
          .from(lesson_progress)
          .where(
            and(
              inArray(lesson_progress.program_id, programIds),
              eq(lesson_progress.completed, true)
            )
          )
          .groupBy(lesson_progress.client_id, lesson_progress.program_id)
      : Promise.resolve([]),
  ]);

  const clientsById = Object.fromEntries(
    clientProfiles.map((c) => [c.id, c])
  );
  const lessonCounts = Object.fromEntries(
    lessonCountRows.map((row) => [row.program_id, row.count])
  );
  const completedCounts: Record<string, number> = {};
  for (const row of progressRows) {
    completedCounts[`${row.client_id}:${row.program_id}`] = row.completed_count;
  }

  return (
    <LiveTrainerDashboard
      trainer={{
        id: profile.id,
        display_name: profile.display_name,
        specialty: profile.specialty || "Personal Training",
        session_rate_cents: profile.session_rate_cents,
      }}
      isAdmin={isAdmin}
      initialPayments={initialPayments}
      initialBookings={initialBookings}
      initialEnrollments={initialEnrollments}
      sealedPayments={sealedPayments}
      sealedBookings={sealedBookings}
      sealedEnrollments={sealedEnrollments}
      initialPrograms={trainerPrograms}
      lessonCounts={lessonCounts}
      completedCounts={completedCounts}
      clientsById={clientsById}
    />
  );
}

export default function TrainerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
          <div className="h-12 w-64 animate-pulse rounded-2xl bg-black/8 dark:bg-white/10" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[22px] bg-black/8 dark:bg-white/10"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-[26px] bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <TrainerDashboardServer />
    </Suspense>
  );
}
