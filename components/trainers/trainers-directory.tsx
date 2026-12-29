"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  MessageSquare,
  Search,
} from "lucide-react";
import type { TrainerPublicProfile } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

const SPECIALTY_FILTERS = [
  "All",
  "Strength",
  "Mobility",
  "Conditioning",
  "HIIT",
] as const;

type SpecialtyFilter = (typeof SPECIALTY_FILTERS)[number];
type SortOption = "featured" | "rate-asc" | "rate-desc";

function matchesSpecialty(
  trainer: TrainerPublicProfile,
  filter: SpecialtyFilter
) {
  if (filter === "All") return true;
  const hay = `${trainer.specialty} ${trainer.headline}`.toLowerCase();
  return hay.includes(filter.toLowerCase());
}

export function TrainersDirectory({
  trainers,
  currentUserId,
}: {
  trainers: TrainerPublicProfile[];
  currentUserId?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState<SpecialtyFilter>("All");
  const [sort, setSort] = useState<SortOption>("featured");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = trainers.filter((trainer) => {
      if (!matchesSpecialty(trainer, specialty)) return false;
      if (!q) return true;
      return (
        trainer.display_name.toLowerCase().includes(q) ||
        trainer.specialty.toLowerCase().includes(q) ||
        trainer.headline.toLowerCase().includes(q) ||
        trainer.location.toLowerCase().includes(q)
      );
    });

    if (sort === "rate-asc") {
      return [...list].sort(
        (a, b) => a.session_rate_cents - b.session_rate_cents
      );
    }
    if (sort === "rate-desc") {
      return [...list].sort(
        (a, b) => b.session_rate_cents - a.session_rate_cents
      );
    }
    return list;
  }, [trainers, query, specialty, sort]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-[-0.035em] text-[#111315] sm:text-4xl lg:text-[42px] dark:text-white">
            Personal{" "}
            <span className="text-[#4A7A07] dark:text-[#B8F227]">Trainers</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
            Discover verified coaches for private 60-minute 1-on-1 video
            sessions, direct coach chat, and structured workout programs.
          </p>
        </div>

        <Link
          href="/onboarding"
          className="inline-flex items-center gap-2 self-start rounded-full bg-[#141619] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] lg:self-auto dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
        >
          Coach on Repwise
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="glass-band mt-8 rounded-[28px] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {SPECIALTY_FILTERS.map((item) => {
              const active = specialty === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSpecialty(item)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                      : "bg-white text-[#525866] border border-black/8 hover:text-[#111315] dark:bg-[#1A1F27] dark:text-[#A1AAB8] dark:border-white/10 dark:hover:text-white"
                  )}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search trainers..."
                aria-label="Search personal trainers"
                className="h-10 w-full rounded-full border border-black/8 bg-white pl-10 pr-4 text-sm text-[#111315] placeholder:text-[#5B6370] focus:border-[#4A7A07] focus:outline-none focus:ring-2 focus:ring-[#B8F227]/45 dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#8C95A6] dark:focus:border-[#B8F227]"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              aria-label="Sort trainers"
              className="h-10 rounded-full border border-black/8 bg-white px-4 text-xs font-semibold text-[#111315] focus:border-[#4A7A07] focus:outline-none dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:focus:border-[#B8F227] cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rate-asc">Rate: Low to High</option>
              <option value="rate-desc">Rate: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-band mt-8 rounded-[28px] p-12 text-center">
          <p className="text-sm font-bold text-[#111315] dark:text-white">
            No matching trainers
          </p>
          <p className="mt-1 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
            Try clearing your search or selecting another specialty.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSpecialty("All");
              setSort("featured");
            }}
            className="mt-4 rounded-full bg-[#141619] px-5 py-2 text-xs font-semibold text-white dark:bg-[#F4F6F9] dark:text-[#111315] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {filtered.map((trainer) => {
            const programsCount = trainer.programs_count ?? 0;
            const isOwnProfile = Boolean(
              currentUserId && currentUserId === trainer.id
            );

            return (
              <div
                key={trainer.id}
                className="group flex flex-col overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_10px_28px_-14px_rgba(17,19,21,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-18px_rgba(17,19,21,0.12)] sm:flex-row dark:border-white/[0.08] dark:bg-[#12151B] dark:hover:border-white/[0.16]"
              >
                <Link
                  href={`/trainers/${trainer.id}`}
                  className="relative aspect-[4/3.6] w-full shrink-0 overflow-hidden bg-[#EEF0F3] sm:aspect-auto sm:w-44 xl:w-52 dark:bg-[#1A1F27]"
                >
                  <Image
                    src={trainer.avatar_url}
                    alt={trainer.display_name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 176px, 208px"
                    unoptimized={
                      trainer.avatar_url.startsWith("http") ||
                      trainer.avatar_url.startsWith("/api/")
                    }
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between p-5 xl:p-6">
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <Link
                        href={`/trainers/${trainer.id}`}
                        className="min-w-0"
                      >
                        <h2 className="truncate text-lg font-extrabold tracking-[-0.02em] text-[#111315] transition-colors group-hover:text-[#4A7A07] dark:text-white dark:group-hover:text-[#B8F227]">
                          {trainer.display_name}
                        </h2>
                      </Link>
                      <span className="shrink-0 font-mono text-sm font-extrabold tabular-nums text-[#111315] dark:text-white">
                        {formatCurrency(trainer.session_rate_cents)}
                        <span className="font-sans text-xs font-normal text-[#5B6370] dark:text-[#8C95A6]">
                          /hr
                        </span>
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                      {trainer.specialty}
                    </p>

                    <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
                      {trainer.bio ||
                        trainer.headline ||
                        "1-on-1 personal coaching and structured training progressions."}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6370] dark:text-[#8E96A4]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {trainer.location}
                      </span>
                      <span>
                        {programsCount}{" "}
                        {programsCount === 1 ? "program" : "programs"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-black/[0.05] pt-4 dark:border-white/[0.08]">
                    {isOwnProfile ? (
                      <>
                        <Link
                          href="/dashboard/trainer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                        >
                          Manage in Studio
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        <span className="rounded-full bg-[#F4F6F8] px-3 py-1.5 text-[11px] font-semibold text-[#5B6370] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                          Your profile
                        </span>
                      </>
                    ) : (
                      <>
                        <Link
                          href={`/trainers/${trainer.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227] px-4 py-2 text-xs font-bold text-[#111315] transition-colors hover:bg-[#A8E318]"
                        >
                          Book 1-on-1
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>

                        <Link
                          href={`/messages?trainer=${trainer.id}`}
                          aria-label={`Message ${trainer.display_name}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F4F6F8] px-3.5 py-2 text-xs font-semibold text-[#111315] transition-colors hover:bg-[#141619] hover:text-white dark:border-white/12 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:hover:bg-[#F4F6F9] dark:hover:text-[#111315]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Message
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
