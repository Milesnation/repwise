import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  MessageSquare,
  PlayCircle,
  Video,
} from "lucide-react";
import {
  BOOKINGS,
  CLIENT_ENROLLMENTS,
  DEMO_CLIENT,
  getProgramById,
  getTrainerById,
} from "@/lib/mock-data";

export default function ClientDashboardPage() {
  const myBookings = BOOKINGS.filter((b) => b.client_id === DEMO_CLIENT.id);

  const totalLessons = CLIENT_ENROLLMENTS.reduce((sum, enr) => {
    const prog = getProgramById(enr.program_id);
    return sum + (prog?.lessons.length ?? 0);
  }, 0);

  const completedLessons = CLIENT_ENROLLMENTS.reduce(
    (sum, enr) => sum + enr.completed_lesson_ids.length,
    0
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            Welcome back,{" "}
            <span className="text-[#5D940D] dark:text-[#B8F227]">
              {DEMO_CLIENT.display_name.split(" ")[0]}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#767E8C] dark:text-[#A1AAB8]">
            Your programs and upcoming 1-on-1 coaching sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/messages"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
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
          { label: "Active Programs", value: String(CLIENT_ENROLLMENTS.length) },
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
            <p className="text-xs font-medium text-[#767E8C] dark:text-[#A1AAB8]">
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

          <div className="space-y-4">
            {CLIENT_ENROLLMENTS.map((enrollment) => {
              const program = getProgramById(enrollment.program_id)!;
              const trainer = getTrainerById(program.trainer_id)!;
              const pct = Math.round(
                (enrollment.completed_lesson_ids.length /
                  program.lessons.length) *
                  100
              );

              return (
                <div
                  key={enrollment.id}
                  className="card-elevated overflow-hidden rounded-[24px] p-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-40 dark:bg-[#1A1F27]">
                      <Image
                        src={program.cover_image_url}
                        alt={program.title}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="truncate text-base font-bold text-[#111315] dark:text-white">
                          {program.title}
                        </h3>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#5D940D] dark:text-[#B8F227]">
                          {pct}%
                        </span>
                      </div>

                      <p className="text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                        {trainer.display_name} ·{" "}
                        {enrollment.completed_lesson_ids.length} of{" "}
                        {program.lessons.length} lessons
                      </p>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF3] dark:bg-white/10">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227]"
                        />
                      </div>

                      <div className="pt-1">
                        <Link
                          href={`/programs/${program.slug}`}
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
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
              Upcoming 1-on-1s
            </h2>
            <Link
              href="/#trainers"
              className="text-xs font-semibold text-[#5D940D] hover:underline dark:text-[#B8F227]"
            >
              Book new
            </Link>
          </div>

          <div className="space-y-4">
            {myBookings.map((booking) => {
              const trainer = getTrainerById(booking.trainer_id)!;
              return (
                <div
                  key={booking.id}
                  className="glass-band rounded-[24px] p-5 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <Image
                      src={trainer.avatar_url}
                      alt={trainer.display_name}
                      width={44}
                      height={44}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/trainers/${trainer.id}`}
                        className="truncate text-sm font-bold text-[#111315] hover:text-[#5D940D] dark:text-white dark:hover:text-[#B8F227]"
                      >
                        {trainer.display_name}
                      </Link>
                      <p className="flex items-center gap-1.5 text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                        <CalendarClock className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
                        {booking.date_label} · {booking.time_label}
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
                      href={`/messages?trainer=${trainer.id}`}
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
        </section>
      </div>
    </div>
  );
}
