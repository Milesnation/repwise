import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { ArrowLeft, ArrowRight, MapPin, MessageSquare } from "lucide-react";
import { BookingWidget } from "@/components/bookings/booking-widget";
import { getCurrentSession } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { enrollments, lessons, profiles, programs } from "@/lib/db/schema";
import { formatCurrency } from "@/lib/utils";

async function TrainerProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  const [trainerRows, session] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(and(eq(profiles.id, id), eq(profiles.role, "trainer")))
      .limit(1),
    getCurrentSession(),
  ]);

  const trainer = trainerRows[0];
  if (!trainer) {
    notFound();
  }

  const isOwnProfile = session?.user.id === trainer.id;

  const [trainerPrograms, lessonCountRows, enrollmentCountRows] =
    await Promise.all([
      db
        .select()
        .from(programs)
        .where(
          and(eq(programs.trainer_id, trainer.id), eq(programs.published, true))
        )
        .orderBy(desc(programs.created_at)),
      db
        .select({
          program_id: lessons.program_id,
          count: sql<number>`count(*)::int`,
        })
        .from(lessons)
        .groupBy(lessons.program_id),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(enrollments)
        .where(eq(enrollments.trainer_id, trainer.id)),
    ]);

  const lessonCounts = new Map(
    lessonCountRows.map((r) => [r.program_id, r.count])
  );
  const clientsCoached = enrollmentCountRows[0]?.count ?? 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/trainers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6370] transition-colors hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Trainers
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-8">
          <div className="glass-band rounded-[30px] p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] border border-white bg-[#EAECEF] shadow-sm sm:h-32 sm:w-32 dark:border-white/12 dark:bg-[#1A1F27]">
                <Image
                  src={trainer.avatar_url}
                  alt={trainer.display_name}
                  fill
                  sizes="128px"
                  unoptimized={
                    trainer.avatar_url.startsWith("http") ||
                    trainer.avatar_url.startsWith("/api/")
                  }
                  className="object-cover object-top"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#4A7A07] dark:text-[#B8F227]">
                  {trainer.specialty || "Personal Trainer"}
                </p>
                <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
                  {trainer.display_name}
                </h1>
                <p className="flex items-center gap-1.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                  <MapPin className="h-3.5 w-3.5" />
                  {trainer.location || "Remote · Live Video"}
                  {clientsCoached > 0
                    ? ` · ${clientsCoached} enrolled ${clientsCoached === 1 ? "athlete" : "athletes"}`
                    : ""}
                </p>

                <div className="pt-1.5 flex flex-wrap items-center gap-2">
                  {isOwnProfile ? (
                    <>
                      <Link
                        href="/dashboard/trainer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                      >
                        Open Trainer Studio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/onboarding"
                        className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                      >
                        Edit Profile
                      </Link>
                    </>
                  ) : (
                    <Link
                      href={`/messages?trainer=${trainer.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                      Message Coach
                    </Link>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-7 border-t border-black/[0.06] pt-6 space-y-4 dark:border-white/[0.08]">
              <p className="text-sm leading-relaxed text-[#2C313A] dark:text-[#D5DCE6]">
                {trainer.bio ||
                  trainer.headline ||
                  "Dedicated 1-on-1 personal coaching focused on sustainable strength, form mastery, and measurable weekly progress."}
              </p>
              {trainer.credentials.length > 0 && (
                <p className="text-xs font-medium text-[#5B6370] dark:text-[#8C95A6]">
                  {trainer.credentials.join(" · ")}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-[-0.025em] text-[#111315] dark:text-white">
              Programs by{" "}
              <span className="text-[#4A7A07] dark:text-[#B8F227]">
                {trainer.display_name.split(" ")[0]}
              </span>
            </h2>

            {trainerPrograms.length === 0 ? (
              <div className="card-elevated rounded-[22px] p-6 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                No published workout programs yet. Book a 1-on-1 session or
                message {trainer.display_name.split(" ")[0]} directly.
              </div>
            ) : (
              <div className="grid gap-4">
                {trainerPrograms.map((program) => {
                  const lessonCount = lessonCounts.get(program.id) ?? 0;
                  return (
                    <Link
                      key={program.id}
                      href={`/programs/${program.slug}`}
                      className="card-elevated group flex flex-col gap-4 overflow-hidden rounded-[22px] p-3.5 transition-all hover:-translate-y-0.5 sm:flex-row sm:items-center"
                    >
                      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-44 dark:bg-[#1A1F27]">
                        <Image
                          src={program.cover_image_url}
                          alt={program.title}
                          fill
                          sizes="180px"
                          unoptimized={
                            program.cover_image_url.startsWith("http") ||
                            program.cover_image_url.startsWith("/api/")
                          }
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex flex-1 items-center justify-between gap-4 px-1">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                            {program.category} · {program.level}
                          </p>
                          <h3 className="mt-1 truncate text-base font-bold text-[#111315] group-hover:text-[#4A7A07] transition-colors dark:text-white dark:group-hover:text-[#B8F227]">
                            {program.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                            {lessonCount}{" "}
                            {lessonCount === 1 ? "video lesson" : "video lessons"}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-sm font-extrabold tabular-nums text-[#111315] dark:text-white">
                            {formatCurrency(program.price_cents)}
                          </span>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#111315] group-hover:bg-[#141619] group-hover:text-[#B8F227] transition-colors dark:bg-[#222832] dark:text-white dark:group-hover:bg-[#B8F227] dark:group-hover:text-[#111315]">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          {isOwnProfile ? (
            <div className="card-elevated rounded-[28px] p-6 sm:p-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] pb-5 dark:border-white/[0.08]">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
                    Your Public Booking Card
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                    60-minute live Stream video call
                  </p>
                </div>
                <p className="font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
                  {formatCurrency(
                    trainer.session_rate_cents > 0
                      ? trainer.session_rate_cents
                      : 9500
                  )}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
                You are viewing your own coach profile. Clients see your live
                available time slots here to book and pay for 1-on-1 sessions.
              </p>
              <div className="flex flex-col gap-2.5">
                <Link
                  href="/dashboard/trainer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141619] py-3 text-xs font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A8E318]"
                >
                  Open Trainer Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/onboarding"
                  className="flex w-full items-center justify-center rounded-full border border-black/10 bg-white py-2.5 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                >
                  Update Rate & Bio
                </Link>
              </div>
            </div>
          ) : (
            <BookingWidget
              trainer={{
                id: trainer.id,
                display_name: trainer.display_name,
                session_rate_cents:
                  trainer.session_rate_cents > 0
                    ? trainer.session_rate_cents
                    : 9500,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function TrainerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-[30px] bg-black/5 dark:bg-white/5" />
        </div>
      }
    >
      <TrainerProfileLoader params={params} />
    </Suspense>
  );
}
