import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { eq, sql } from "drizzle-orm";
import { LiveAdminDashboard } from "@/components/admin/live-admin-dashboard";
import { isAdminAccount } from "@/lib/auth/admin";
import { requireProfile } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { lesson_progress, lessons } from "@/lib/db/schema";
import {
  allBookingsQuery,
  allEnrollmentsQuery,
  allPaymentsQuery,
  allProfilesQuery,
  allProgramsQuery,
} from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";

async function AdminDashboardServer() {
  await connection();
  const { user, profile } = await requireProfile();

  const isAdmin = isAdminAccount({
    email: user.email,
    role: profile.role,
  });

  if (!isAdmin) {
    redirect("/dashboard");
  }

  const paymentsQ = allPaymentsQuery();
  const bookingsQ = allBookingsQuery();
  const enrollmentsQ = allEnrollmentsQuery();
  const programsQ = allProgramsQuery();
  const profilesQ = allProfilesQuery();

  const rt = isRealtimeConfigured() ? getRealtime() : null;

  const [
    initialPayments,
    initialBookings,
    initialEnrollments,
    initialPrograms,
    initialProfiles,
    sealedPayments,
    sealedBookings,
    sealedEnrollments,
    sealedPrograms,
    sealedProfiles,
    lessonCountRows,
    completedProgressRow,
  ] = await Promise.all([
    paymentsQ,
    bookingsQ,
    enrollmentsQ,
    programsQ,
    profilesQ,
    rt ? rt.seal({ query: paymentsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: bookingsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: enrollmentsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: programsQ }) : Promise.resolve(null),
    rt ? rt.seal({ query: profilesQ }) : Promise.resolve(null),
    db
      .select({
        program_id: lessons.program_id,
        count: sql<number>`count(*)::int`,
      })
      .from(lessons)
      .groupBy(lessons.program_id),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(lesson_progress)
      .where(eq(lesson_progress.completed, true)),
  ]);

  const lessonCounts = Object.fromEntries(
    lessonCountRows.map((row) => [row.program_id, row.count])
  );

  return (
    <LiveAdminDashboard
      admin={{
        id: profile.id,
        display_name: profile.display_name,
        email: user.email,
      }}
      initialPayments={initialPayments}
      initialBookings={initialBookings}
      initialEnrollments={initialEnrollments}
      initialPrograms={initialPrograms}
      initialProfiles={initialProfiles}
      sealedPayments={sealedPayments}
      sealedBookings={sealedBookings}
      sealedEnrollments={sealedEnrollments}
      sealedPrograms={sealedPrograms}
      sealedProfiles={sealedProfiles}
      lessonCounts={lessonCounts}
      totalLessonsCompleted={completedProgressRow[0]?.count ?? 0}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 py-10 space-y-6">
          <div className="h-12 w-72 animate-pulse rounded-2xl bg-black/8 dark:bg-white/10" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[22px] bg-black/8 dark:bg-white/10"
              />
            ))}
          </div>
          <div className="h-96 animate-pulse rounded-[26px] bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <AdminDashboardServer />
    </Suspense>
  );
}
