import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Dumbbell,
  MessageSquare,
  Video,
} from "lucide-react";
import { CinematicHero } from "@/components/home/cinematic-hero";
import { ScrollRevealSections } from "@/components/home/scroll-reveal-sections";
import { LiveCatalogServer } from "@/components/marketplace/live-catalog-server";
import { getCurrentSession } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { formatCurrency } from "@/lib/utils";

async function FeaturedTrainersSection() {
  await connection();

  const [trainerRows, session] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(eq(profiles.role, "trainer"))
      .orderBy(desc(profiles.created_at))
      .limit(4),
    getCurrentSession(),
  ]);

  const currentUserId = session?.user.id ?? null;
  const hasMoreTrainers = trainerRows.length > 3;
  const trainers = trainerRows.slice(0, 3);
  const spotlightTrainer = trainers[0];

  return (
    <>
      {/* 4. DIRECT COACHING SPOTLIGHT */}
      <section
        data-scroll-section
        className="mx-auto w-full max-w-6xl px-4 py-12"
      >
        <div className="glass-band rounded-[32px] p-6 sm:p-8 lg:p-10">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[24px] bg-[#EAECEF] dark:bg-[#171B22]">
                <Image
                  src="/images/coach-elena.jpg"
                  alt="Repwise Coaching"
                  fill
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover object-top"
                />
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#111315] dark:text-white">
                Direct Coaching{" "}
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  Without Guesswork
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-pretty text-[#4A515D] dark:text-[#A6AFBE]">
                Get real-time form feedback in coach chat and join your private
                1-on-1 room whenever it is time to refine technique.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                >
                  Open Chat
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/trainer"
                  className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-semibold text-[#111315] hover:border-black/20 dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:border-white/25"
                >
                  Trainer Studio
                </Link>
              </div>
            </div>

            {spotlightTrainer && (
              <div className="lg:col-span-3 border-t border-black/[0.07] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7 dark:border-white/[0.08]">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Image
                      src={spotlightTrainer.avatar_url}
                      alt={spotlightTrainer.display_name}
                      width={44}
                      height={44}
                      unoptimized={
                        spotlightTrainer.avatar_url.startsWith("http") ||
                        spotlightTrainer.avatar_url.startsWith("/api/")
                      }
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#111315] dark:text-white">
                        {spotlightTrainer.display_name}
                      </p>
                      <p className="text-xs text-[#5B6370] dark:text-[#A6AFBE]">
                        60-Min 1-on-1
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-medium text-[#111315] dark:text-[#F4F6F9]">
                    <CalendarClock
                      className="h-3.5 w-3.5 shrink-0 text-[#4A7A07] dark:text-[#B8F227]"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {formatCurrency(
                        spotlightTrainer.session_rate_cents > 0
                          ? spotlightTrainer.session_rate_cents
                          : 9500
                      )}{" "}
                      · Live HD Video
                    </span>
                  </div>

                  {spotlightTrainer.id === currentUserId ? (
                    <Link
                      href="/dashboard/trainer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141619] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                    >
                      Manage in Studio
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link
                      href={`/trainers/${spotlightTrainer.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B8F227] py-2.5 text-xs font-bold text-[#111315] transition-colors hover:bg-[#A8E318]"
                    >
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      Book 1-on-1 Session
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. MEET YOUR TRAINERS */}
      <section
        id="trainers"
        data-scroll-section
        className="mx-auto w-full max-w-6xl px-4 py-12"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
              Meet Your{" "}
              <span className="text-[#4A7A07] dark:text-[#B8F227]">
                Trainers
              </span>
            </h2>
            <p className="mt-1.5 text-sm text-[#525866] dark:text-[#A1AAB8]">
              Book a private 60-minute session or message a coach directly.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {hasMoreTrainers && (
              <Link
                href="/trainers"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#111315] hover:border-black/20 dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:border-white/25"
              >
                See all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
            >
              Coach on Repwise
            </Link>
          </div>
        </div>

        {trainers.length === 0 ? (
          <div className="mt-8 rounded-[26px] border border-dashed border-black/12 bg-white/60 p-10 text-center dark:border-white/12 dark:bg-[#12151B]/60">
            <p className="text-sm font-semibold text-[#111315] dark:text-white">
              No trainers published yet
            </p>
            <p className="mt-1 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
              Trainers who complete onboarding will appear here automatically.
            </p>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trainers.map((trainer) => (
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
                  unoptimized={
                    trainer.avatar_url.startsWith("http") ||
                    trainer.avatar_url.startsWith("/api/")
                  }
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href={`/trainers/${trainer.id}`} className="min-w-0">
                      <h3 className="truncate text-[16px] font-bold tracking-[-0.02em] text-[#111315] group-hover:text-[#4A7A07] transition-colors dark:text-white dark:group-hover:text-[#B8F227]">
                        {trainer.display_name}
                      </h3>
                    </Link>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#111315] dark:text-white">
                      {formatCurrency(
                        trainer.session_rate_cents > 0
                          ? trainer.session_rate_cents
                          : 9500
                      )}
                      <span className="font-sans font-normal text-[#5B6370] dark:text-[#8C95A6]">
                        /hr
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#5B6370] dark:text-[#A1AAB8]">
                    {trainer.specialty || "Personal Trainer"}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 pt-3.5 border-t border-black/[0.05] dark:border-white/[0.08]">
                  {trainer.id === currentUserId ? (
                    <>
                      <Link
                        href="/dashboard/trainer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] transition-colors hover:text-[#4A7A07] dark:text-[#F4F6F9] dark:hover:text-[#B8F227]"
                      >
                        Manage in Studio
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                      <span className="text-[11px] font-semibold text-[#5B6370] dark:text-[#8C95A6]">
                        Your profile
                      </span>
                    </>
                  ) : (
                    <>
                      <Link
                        href={`/trainers/${trainer.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] transition-colors hover:text-[#4A7A07] dark:text-[#F4F6F9] dark:hover:text-[#B8F227]"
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
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* 1. HERO SECTION */}
      <CinematicHero />

      {/* 2–5. EDITORIAL SECTIONS BELOW HERO */}
      <ScrollRevealSections>
        {/* 2. TRAINING PILLARS */}
        <section
          id="pillars"
          data-scroll-section
          className="mx-auto w-full max-w-6xl px-4 py-12"
        >
          <div className="glass-band rounded-[32px] p-6 sm:p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4 space-y-4">
                <h2 className="text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#111315] dark:text-white">
                  Transform Your <br />
                  <span className="text-[#4A7A07] dark:text-[#B8F227]">
                    Training Journey
                  </span>
                </h2>
                <p className="text-sm leading-relaxed text-pretty text-[#4A515D] dark:text-[#A6AFBE]">
                  Structured video programs, direct coach messaging, and private
                  1-on-1 calls in one workspace.
                </p>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-semibold text-[#111315] transition-all hover:bg-[#141619] hover:text-white dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#F4F6F9] dark:hover:text-[#111315]"
                >
                  Explore Workspace
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="lg:col-span-8 grid divide-y divide-black/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-white/[0.08]">
                {[
                  {
                    icon: Video,
                    title: "1-on-1 Coaching",
                    desc: "Private 60-minute video form checks.",
                    action: "Book a coach",
                    href: "/trainers",
                  },
                  {
                    icon: Dumbbell,
                    title: "Video Programs",
                    desc: "Structured lessons with progress tracking.",
                    action: "Watch lessons",
                    href: "/#programs",
                  },
                  {
                    icon: MessageSquare,
                    title: "Direct Chat",
                    desc: "Threaded feedback with your coach.",
                    action: "Message coach",
                    href: "/messages",
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      className={`group flex flex-col justify-between py-5 transition-colors sm:py-2 sm:px-6 ${
                        idx === 0 ? "sm:pl-4" : ""
                      } ${idx === 2 ? "sm:pr-2" : ""}`}
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <Icon
                            className="h-4 w-4 shrink-0 text-[#4A7A07] dark:text-[#B8F227]"
                            aria-hidden="true"
                          />
                          <h3 className="text-[15px] font-bold tracking-tight text-[#111315] transition-colors group-hover:text-[#4A7A07] dark:text-white dark:group-hover:text-[#B8F227]">
                            {item.title}
                          </h3>
                        </div>
                        <p className="mt-2.5 text-[13px] leading-relaxed text-[#5B6370] dark:text-[#A6AFBE]">
                          {item.desc}
                        </p>
                      </div>
                      <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#111315] transition-colors group-hover:text-[#4A7A07] dark:text-[#D5DCE6] dark:group-hover:text-[#B8F227]">
                        <span>{item.action}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3. WORKOUT PROGRAMS CATALOG (Live via Lakebase Postgres + Neon Realtime) */}
        <div data-scroll-section>
          <Suspense
            fallback={
              <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:py-24">
                <div className="h-10 w-64 animate-pulse rounded-full bg-black/8 dark:bg-white/10" />
                <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-black/5 dark:bg-white/5"
                    />
                  ))}
                </div>
              </section>
            }
          >
            <LiveCatalogServer maxItems={3} seeAllHref="/programs" />
          </Suspense>
        </div>

        {/* 4 & 5. COACHING SPOTLIGHT & LIVE TRAINERS FROM POSTGRES */}
        <Suspense
          fallback={
            <section className="mx-auto w-full max-w-6xl px-4 py-12">
              <div className="h-72 animate-pulse rounded-[32px] bg-black/5 dark:bg-white/5" />
            </section>
          }
        >
          <FeaturedTrainersSection />
        </Suspense>
      </ScrollRevealSections>
    </div>
  );
}
