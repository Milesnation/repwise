import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import {
  ArrowRight,
  CalendarClock,
  MessageSquare,
  PlayCircle,
  Video,
} from "lucide-react";
import { requireProfile } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  bookings,
  enrollments,
  lesson_progress,
  lessons,
  profiles,
  programs,
} from "@/lib/db/schema";

async function ClientDashboardLoader() {
  await connection();
  const { profile } = await requireProfile();

  const [myEnrollments, myBookings, completedRows] = await Promise.all([
    db
      .select({
        enrollment_id: enrollments.id,
        program_id: enrollments.program_id,
        trainer_id: enrollments.trainer_id,
        created_at: enrollments.created_at,
        program_slug: programs.slug,
        program_title: programs.title,
        program_cover: programs.cover_image_url,
        trainer_name: profiles.display_name,
      })
      .from(enrollments)
      .innerJoin(programs, eq(programs.id, enrollments.program_id))
      .innerJoin(profiles, eq(profiles.id, enrollments.trainer_id))
      .where(eq(enrollments.client_id, profile.id))
      .orderBy(desc(enrollments.created_at)),
    db
      .select({
        id: bookings.id,
        trainer_id: bookings.trainer_id,
        scheduled_at: bookings.scheduled_at,
        status: bookings.status,
        focus_note: bookings.focus_note,
        trainer_name: profiles.display_name,
        trainer_avatar: profiles.avatar_url,
      })
      .from(bookings)
      .innerJoin(profiles, eq(profiles.id, bookings.trainer_id))
      .where(
        and(
          eq(bookings.client_id, profile.id),
          ne(bookings.status, "cancelled")
        )
      )
      .orderBy(desc(bookings.scheduled_at)),
    db
      .select({
        program_id: lesson_progress.program_id,
        count: sql<number>`count(*)::int`,
      })
      .from(lesson_progress)
      .where(
        and(
          eq(lesson_progress.client_id, profile.id),
          eq(lesson_progress.completed, true)
        )
      )
      .groupBy(lesson_progress.program_id),
  ]);

  const enrolledProgramIds = myEnrollments.map((e) => e.program_id);
  const lessonCountRows =
    enrolledProgramIds.length > 0
      ? await db
          .select({
            program_id: lessons.program_id,
            count: sql<number>`count(*)::int`,
          })
          .from(lessons)
          .where(inArray(lessons.program_id, enrolledProgramIds))
          .groupBy(lessons.program_id)
      : [];

  const lessonCountMap = new Map(
    lessonCountRows.map((r) => [r.program_id, r.count])
  );
  const completedMap = new Map(
    completedRows.map((r) => [r.program_id, r.count])
  );

  const totalLessons = myEnrollments.reduce(
    (sum, enr) => sum + (lessonCountMap.get(enr.program_id) ?? 0),
    0
  );
  const completedLessons = myEnrollments.reduce(
    (sum, enr) => sum + (completedMap.get(enr.program_id) ?? 0),
    0
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            Welcome back,{" "}
            <span className="text-[#4A7A07] dark:text-[#B8F227]">
              {profile.display_name.split(" ")[0]}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#5B6370] dark:text-[#A1AAB8]">
            Your enrolled programs and confirmed 1-on-1 coaching sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/messages"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
            Messages
          </Link>
          <Link
            href="/#programs"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#141619] px-4 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
          >
            Explore
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Active Programs", value: String(myEnrollments.length) },
          {
            label: "Lessons Completed",
            value: `${completedLessons} / ${totalLessons}`,
          },
          { label: "Upcoming 1-on-1s", value: String(myBookings.length) },
        ].map((metric) => (
          <div
            key={metric.label}
            className="card-elevated rounded-[22px] px-6 py-5"
          >
            <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
              {metric.label}
            </p>
            <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
            My Programs
          </h2>

          {myEnrollments.length === 0 ? (
            <div className="card-elevated rounded-[24px] p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#111315] dark:text-white">
                No programs enrolled yet
              </p>
              <p className="text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                Browse workout programs and unlock lifetime HD lessons.
              </p>
              <Link
                href="/#programs"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227] px-5 py-2 text-xs font-bold text-[#111315]"
              >
                Explore Programs
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myEnrollments.map((enrollment) => {
                const total = lessonCountMap.get(enrollment.program_id) ?? 0;
                const done = completedMap.get(enrollment.program_id) ?? 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <div
                    key={enrollment.enrollment_id}
                    className="card-elevated overflow-hidden rounded-[24px] p-4"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-40 dark:bg-[#1A1F27]">
                        <Image
                          src={enrollment.program_cover}
                          alt={enrollment.program_title}
                          fill
                          unoptimized={
                            enrollment.program_cover.startsWith("http") ||
                            enrollment.program_cover.startsWith("/api/")
                          }
                          sizes="160px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="truncate text-base font-bold text-[#111315] dark:text-white">
                            {enrollment.program_title}
                          </h3>
                          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#4A7A07] dark:text-[#B8F227]">
                            {pct}%
                          </span>
                        </div>

                        <p className="text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                          {enrollment.trainer_name} · {done} of {total} lessons
                        </p>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF3] dark:bg-white/10">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227]"
                          />
                        </div>

                        <div className="pt-1">
                          <Link
                            href={`/programs/${enrollment.program_slug}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                          >
                            <PlayCircle className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                            Continue
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
              Upcoming 1-on-1s
            </h2>
            <Link
              href="/trainers"
              className="text-xs font-semibold text-[#4A7A07] hover:underline dark:text-[#B8F227]"
            >
              Book new
            </Link>
          </div>

          {myBookings.length === 0 ? (
            <div className="glass-band rounded-[24px] p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#111315] dark:text-white">
                No 1-on-1 sessions booked yet
              </p>
              <p className="text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                Pick a personal trainer and reserve a 60-minute live video room.
              </p>
              <Link
                href="/trainers"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-5 py-2 text-xs font-bold text-white dark:bg-[#B8F227] dark:text-[#111315]"
              >
                Browse Trainers
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myBookings.map((booking) => {
                const when = new Intl.DateTimeFormat("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }).format(booking.scheduled_at);

                return (
                  <div
                    key={booking.id}
                    className="glass-band rounded-[24px] p-5 space-y-4"
                  >
                    <div className="flex items-center gap-3">
                      <Image
                        src={booking.trainer_avatar}
                        alt={booking.trainer_name}
                        width={44}
                        height={44}
                        unoptimized={
                          booking.trainer_avatar.startsWith("http") ||
                          booking.trainer_avatar.startsWith("/api/")
                        }
                        className="h-11 w-11 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/trainers/${booking.trainer_id}`}
                          className="truncate text-sm font-bold text-[#111315] hover:text-[#4A7A07] dark:text-white dark:hover:text-[#B8F227]"
                        >
                          {booking.trainer_name}
                        </Link>
                        <p className="flex items-center gap-1.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                          <CalendarClock className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                          {when}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        href={`/calls/${booking.id}`}
                        className="flex items-center justify-center gap-1.5 rounded-full bg-[#B8F227] py-2.5 text-xs font-bold text-[#111315] transition-colors hover:bg-[#A7E418]"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join Call
                      </Link>
                      <Link
                        href={`/messages?trainer=${booking.trainer_id}`}
                        className="flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-white py-2.5 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Message
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ClientDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
          <div className="h-12 w-72 animate-pulse rounded-full bg-black/8 dark:bg-white/10" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[22px] bg-black/5 dark:bg-white/5"
              />
            ))}
          </div>
        </div>
      }
    >
      <ClientDashboardLoader />
    </Suspense>
  );
}
