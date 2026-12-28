import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Dumbbell,
  Flame,
  MessageSquare,
  Play,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LiveCatalog } from "@/components/marketplace/live-catalog";
import { TRAINERS, BOOKINGS } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";

const TELEMETRY_BARS = [32, 48, 40, 62, 54, 78, 65, 92, 74, 86];
const PROGRESS_BARS = [30, 46, 62, 78, 96];

export default function HomePage() {
  const nextBooking = BOOKINGS[0];
  const marcus = TRAINERS[0];

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden hero-radial-glow pt-8 pb-14 sm:pt-12 lg:pt-14 lg:pb-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-7">
            <Badge variant="volt" className="px-3.5 py-1.5 text-xs font-bold">
              #1 Personal Training Platform
            </Badge>

            <h1 className="text-[44px] font-extrabold leading-[1.03] tracking-[-0.035em] text-[#111315] dark:text-[#F4F6F9] sm:text-[56px] lg:text-[62px]">
              Build a <br />
              Stronger You <br />
              <span className="text-[#5D940D] dark:text-[#B8F227]">
                With Repwise
              </span>
            </h1>

            <p className="max-w-md text-base leading-relaxed text-[#525866] dark:text-[#A1AAB8] sm:text-[17px]">
              Verified personal trainers, structured video programs, and live
              1-on-1 coaching in one place.
            </p>

            {/* Primary CTA Pair */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="#programs"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#141619] px-6 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(17,19,21,0.45)] transition-all hover:bg-[#23272D] active:scale-[0.98] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
              >
                Start Training
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/programs/barbell-hypertrophy-blueprint"
                className="inline-flex h-12 items-center gap-2.5 rounded-full border border-black/10 bg-white px-5 text-sm font-semibold text-[#111315] shadow-xs transition-all hover:border-black/20 hover:bg-[#FAFAFA] dark:border-white/12 dark:bg-[#171B22] dark:text-[#F4F6F9] dark:hover:bg-[#1F252F]"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141619] text-[#B8F227] dark:bg-[#B8F227] dark:text-[#111315]">
                  <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                </span>
                Watch Preview
              </Link>
            </div>

            {/* Minimal Proof Metrics */}
            <div className="flex items-center gap-8 pt-3">
              <div>
                <p className="font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#111315] dark:text-white sm:text-3xl">
                  1,400+
                </p>
                <p className="mt-0.5 text-xs text-[#767E8C] dark:text-[#7B8494]">
                  Active Athletes
                </p>
              </div>
              <div
                className="h-9 w-px bg-black/10 dark:bg-white/10"
                aria-hidden="true"
              />
              <div>
                <p className="font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#111315] dark:text-white sm:text-3xl">
                  24+
                </p>
                <p className="mt-0.5 text-xs text-[#767E8C] dark:text-[#7B8494]">
                  Video Lessons
                </p>
              </div>
              <div
                className="h-9 w-px bg-black/10 dark:bg-white/10 hidden sm:block"
                aria-hidden="true"
              />
              <div className="hidden sm:block">
                <p className="font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#111315] dark:text-white sm:text-3xl">
                  1-on-1
                </p>
                <p className="mt-0.5 text-xs text-[#767E8C] dark:text-[#7B8494]">
                  Live Coaching
                </p>
              </div>
            </div>
          </div>

          {/* Right Hero Portrait */}
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="absolute inset-x-10 bottom-4 top-12 rounded-[40px] bg-gradient-to-tr from-[#B8F227]/40 via-[#D9FA7E]/25 to-white/40 blur-[2px] -rotate-2 dark:from-[#B8F227]/22 dark:via-[#B8F227]/8 dark:to-transparent"
            />

            <div className="relative mx-auto max-w-[450px]">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[32px] border border-white/95 bg-[#EFF1F4] shadow-[0_24px_60px_-20px_rgba(17,19,21,0.14)] dark:border-white/12 dark:bg-[#171B22]">
                <Image
                  src="/images/hero-athlete.jpg"
                  alt="Personal trainer curling dumbbells in bright studio"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 450px"
                  className="object-cover object-top"
                />
              </div>

              {/* Clean Coach Avatar Stack */}
              <Link
                href="#trainers"
                className="glass-chip absolute left-3 top-3 flex items-center gap-2 rounded-full px-2.5 py-1.5 transition-transform hover:scale-[1.03] sm:-left-6 sm:top-6"
              >
                <div className="flex -space-x-2">
                  {TRAINERS.map((trainer) => (
                    <Image
                      key={trainer.id}
                      src={trainer.avatar_url}
                      alt={trainer.display_name}
                      width={26}
                      height={26}
                      className="h-6 w-6 rounded-full object-cover ring-2 ring-white dark:ring-[#14181F]"
                    />
                  ))}
                </div>
                <span className="pr-1.5 text-[11px] font-bold text-[#111315] dark:text-white">
                  4 Coaches
                </span>
              </Link>

              {/* Floating Telemetry Chip */}
              <div className="glass-chip absolute bottom-3 right-3 w-40 rounded-2xl p-3 sm:bottom-auto sm:-right-6 sm:top-14">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF4E5] text-[#EA580C] dark:bg-orange-500/15 dark:text-orange-400">
                    <Flame className="h-3.5 w-3.5 fill-current" />
                  </span>
                  <div>
                    <p className="text-[10px] font-medium text-[#767E8C] dark:text-[#A1AAB8]">
                      Session Output
                    </p>
                    <p className="font-mono text-xs font-extrabold tabular-nums text-[#111315] dark:text-white">
                      720 kcal{" "}
                      <span className="text-[#5D940D] dark:text-[#B8F227]">
                        +
                      </span>
                    </p>
                  </div>
                </div>
                <div
                  className="mt-2.5 flex h-7 items-end gap-1"
                  aria-hidden="true"
                >
                  {TELEMETRY_BARS.map((height, i) => (
                    <span
                      key={i}
                      style={{ height: `${height}%` }}
                      className={
                        i >= 6
                          ? "flex-1 rounded-full bg-[#9AE018] dark:bg-[#B8F227]"
                          : "flex-1 rounded-full bg-[#E4E7EC] dark:bg-white/12"
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PILLARS BAND */}
      <section className="mx-auto w-full max-w-6xl px-4 py-6">
        <div className="glass-band rounded-[32px] p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#111315] dark:text-white">
                Transform Your <br />
                <span className="text-[#5D940D] dark:text-[#B8F227]">
                  Training Journey
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
                Structured video programs, direct coach messaging, and private
                1-on-1 calls in one workspace.
              </p>
              <Link
                href="/dashboard/client"
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-semibold text-[#111315] transition-all hover:bg-[#141619] hover:text-white dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#F4F6F9] dark:hover:text-[#111315]"
              >
                Explore Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Video,
                  title: "1-on-1 Coaching",
                  desc: "Private 60-minute video form checks.",
                  href: "/trainers/trainer-marcus",
                },
                {
                  icon: Dumbbell,
                  title: "Video Programs",
                  desc: "Structured lessons with progress tracking.",
                  href: "/programs/barbell-hypertrophy-blueprint",
                },
                {
                  icon: MessageSquare,
                  title: "Direct Chat",
                  desc: "Threaded feedback with your coach.",
                  href: "/messages",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-[24px] bg-white p-6 border border-black/[0.05] shadow-[0_10px_28px_-14px_rgba(17,19,21,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgba(17,19,21,0.12)] dark:bg-[#171B22] dark:border-white/[0.08] dark:hover:border-white/[0.16]"
                  >
                    <div>
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F5F7] text-[#111315] transition-colors group-hover:bg-[#B8F227] dark:bg-[#222832] dark:text-white dark:group-hover:bg-[#B8F227] dark:group-hover:text-[#111315]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-5 text-[15px] font-bold tracking-tight text-[#111315] dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#767E8C] dark:text-[#A1AAB8]">
                        {item.desc}
                      </p>
                    </div>
                    <div className="mt-6 flex justify-end">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#111315] transition-colors group-hover:bg-[#141619] group-hover:text-[#B8F227] dark:bg-[#222832] dark:text-white dark:group-hover:bg-[#B8F227] dark:group-hover:text-[#111315]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* LIVE PROGRAMS MARKETPLACE CATALOG */}
      <LiveCatalog />

      {/* COACHING EXPERIENCE SPLIT SPOTLIGHT */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[28px] border border-white bg-[#EAECEF] shadow-[0_22px_50px_-20px_rgba(17,19,21,0.14)] dark:border-white/10 dark:bg-[#171B22]">
              <Image
                src="/images/coach-elena.jpg"
                alt="Coach Elena Rostova"
                fill
                sizes="(max-width: 1024px) 100vw, 480px"
                className="object-cover object-top"
              />
            </div>

            <div className="glass-chip absolute bottom-4 left-4 flex items-center gap-4 rounded-2xl px-4 py-3">
              <div>
                <p className="text-[11px] font-medium text-[#767E8C] dark:text-[#A1AAB8]">
                  Weekly Progress
                </p>
                <p className="font-mono text-lg font-extrabold tabular-nums text-[#111315] dark:text-white">
                  +85%
                </p>
              </div>
              <div className="flex h-8 items-end gap-1.5" aria-hidden="true">
                {PROGRESS_BARS.map((h, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${h}%` }}
                    className="w-1.5 rounded-full bg-[#9FE61B] dark:bg-[#B8F227]"
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#111315] dark:text-white">
              Direct Coaching{" "}
              <span className="text-[#5D940D] dark:text-[#B8F227]">
                Without Guesswork
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
              Get real-time form feedback in coach chat and join your private
              1-on-1 room whenever it is time to refine technique.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link
                href="/messages"
                className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
              >
                Open Chat
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/dashboard/trainer"
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-semibold text-[#111315] hover:border-black/20 dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:border-white/25"
              >
                Trainer Studio
              </Link>
            </div>
          </div>

          {/* Minimal Next Session Card */}
          <div className="lg:col-span-3">
            <div className="card-elevated rounded-[26px] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <Image
                  src={marcus.avatar_url}
                  alt={marcus.display_name}
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#111315] dark:text-white">
                    {marcus.display_name}
                  </p>
                  <p className="text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                    60-Min 1-on-1
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F6F8] px-3.5 py-2.5 text-xs font-medium text-[#111315] flex items-center gap-2 dark:bg-[#1A1F27] dark:text-[#F4F6F9]">
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#5D940D] dark:text-[#B8F227]" />
                <span className="truncate">Tomorrow · 4:00 PM</span>
              </div>

              <Link
                href={`/calls/${nextBooking.id}`}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B8F227] py-2.5 text-xs font-bold text-[#111315] transition-colors hover:bg-[#A8E318]"
              >
                <Video className="h-3.5 w-3.5" />
                Join Call Room
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PERSONAL TRAINERS */}
      <section id="trainers" className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
              Meet Your{" "}
              <span className="text-[#5D940D] dark:text-[#B8F227]">
                Trainers
              </span>
            </h2>
            <p className="mt-1.5 text-sm text-[#525866] dark:text-[#A1AAB8]">
              Book a private 60-minute session or message a coach directly.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 self-start rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#111315] hover:border-black/20 sm:self-auto dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:border-white/25"
          >
            Coach on Repwise
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TRAINERS.map((trainer) => (
            <div
              key={trainer.id}
              className="group flex flex-col overflow-hidden rounded-[26px] bg-white border border-black/[0.06] shadow-[0_8px_24px_-12px_rgba(17,19,21,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-16px_rgba(17,19,21,0.12)] dark:bg-[#12151B] dark:border-white/[0.08] dark:hover:border-white/[0.16]"
            >
              <Link
                href={`/trainers/${trainer.id}`}
                className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#EEF0F3] dark:bg-[#1A1F27]"
              >
                <Image
                  src={trainer.avatar_url}
                  alt={trainer.display_name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href={`/trainers/${trainer.id}`} className="min-w-0">
                      <h3 className="truncate text-[16px] font-bold tracking-[-0.02em] text-[#111315] group-hover:text-[#5D940D] transition-colors dark:text-white dark:group-hover:text-[#B8F227]">
                        {trainer.display_name}
                      </h3>
                    </Link>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#111315] dark:text-white">
                      {formatCurrency(trainer.session_rate_cents)}
                      <span className="font-sans font-normal text-[#767E8C] dark:text-[#7B8494]">
                        /hr
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#767E8C] dark:text-[#A1AAB8]">
                    {trainer.specialty}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 pt-3.5 border-t border-black/[0.05] dark:border-white/[0.08]">
                  <Link
                    href={`/trainers/${trainer.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] transition-colors hover:text-[#5D940D] dark:text-[#F4F6F9] dark:hover:text-[#B8F227]"
                  >
                    Book session
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <Link
                    href={`/messages?trainer=${trainer.id}`}
                    aria-label={`Message ${trainer.display_name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#525866] transition-colors hover:bg-[#141619] hover:text-[#B8F227] dark:bg-[#1A1F27] dark:text-[#A1AAB8] dark:hover:bg-[#B8F227] dark:hover:text-[#111315]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
