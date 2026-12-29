"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useLiveQuery } from "@neon/realtime-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import { useRealtimeReady } from "@/components/layout/realtime-root";
import type { ProgramRow } from "@/lib/db/schema";
import type { ProgramCategory } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

const CATEGORIES: Array<"All" | ProgramCategory> = [
  "All",
  "Strength",
  "Mobility",
  "Conditioning",
  "HIIT",
];

interface LiveCatalogProps {
  initialPrograms: ProgramRow[];
  sealedQuery: SealedLiveQuery<ProgramRow> | null;
  trainerNames: Record<string, string>;
  lessonCounts: Record<string, number>;
  maxItems?: number;
  seeAllHref?: string;
}

function LiveCatalogRealtimeBridge({
  sealedQuery,
  initialPrograms,
  trainerNames,
  lessonCounts,
  maxItems,
  seeAllHref,
}: {
  sealedQuery: SealedLiveQuery<ProgramRow>;
  initialPrograms: ProgramRow[];
  trainerNames: Record<string, string>;
  lessonCounts: Record<string, number>;
  maxItems?: number;
  seeAllHref?: string;
}) {
  const [query] = useState(sealedQuery);

  const refreshQuery = useCallback(async () => {
    const res = await fetch("/api/realtime/marketplace", { method: "POST" });
    if (!res.ok) {
      throw new Error(`Could not refresh live catalog (${res.status})`);
    }
    return (await res.json()) as SealedLiveQuery<ProgramRow>;
  }, []);

  const { data } = useLiveQuery(query, {
    initialData: initialPrograms,
    refreshQuery,
  });

  return (
    <CatalogView
      programs={data ?? initialPrograms}
      trainerNames={trainerNames}
      lessonCounts={lessonCounts}
      maxItems={maxItems}
      seeAllHref={seeAllHref}
    />
  );
}

export function LiveCatalog({
  initialPrograms,
  sealedQuery,
  trainerNames,
  lessonCounts,
  maxItems,
  seeAllHref,
}: LiveCatalogProps) {
  const realtimeReady = useRealtimeReady();

  if (realtimeReady && sealedQuery) {
    return (
      <LiveCatalogRealtimeBridge
        key={sealedQuery.queryFingerprint}
        sealedQuery={sealedQuery}
        initialPrograms={initialPrograms}
        trainerNames={trainerNames}
        lessonCounts={lessonCounts}
        maxItems={maxItems}
        seeAllHref={seeAllHref}
      />
    );
  }

  return (
    <CatalogView
      programs={initialPrograms}
      trainerNames={trainerNames}
      lessonCounts={lessonCounts}
      maxItems={maxItems}
      seeAllHref={seeAllHref}
    />
  );
}

function CatalogView({
  programs,
  trainerNames,
  lessonCounts,
  maxItems,
  seeAllHref,
}: {
  programs: readonly ProgramRow[];
  trainerNames: Record<string, string>;
  lessonCounts: Record<string, number>;
  maxItems?: number;
  seeAllHref?: string;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ProgramCategory
  >("All");
  const [query, setQuery] = useState("");

  const publishedPrograms = useMemo(
    () => programs.filter((program) => program.published),
    [programs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedPrograms.filter((program) => {
      if (selectedCategory !== "All" && program.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const trainerName = trainerNames[program.trainer_id] ?? "";
      return (
        program.title.toLowerCase().includes(q) ||
        program.category.toLowerCase().includes(q) ||
        trainerName.toLowerCase().includes(q)
      );
    });
  }, [publishedPrograms, selectedCategory, query, trainerNames]);

  const visiblePrograms = useMemo(
    () => (maxItems ? filtered.slice(0, maxItems) : filtered),
    [filtered, maxItems]
  );
  const hasMorePrograms = Boolean(maxItems && filtered.length > maxItems);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [visiblePrograms.length, selectedCategory, query]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof ResizeObserver === "undefined") return;
    let rafId = 0;
    const ro = new ResizeObserver(() => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    });
    ro.observe(section);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const isPreviewGrid = maxItems === 3;

  return (
    <section
      ref={sectionRef}
      id="programs"
      className="mx-auto w-full max-w-6xl px-4 py-20 sm:py-24"
    >
      {/* Quiet Editorial Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-[-0.035em] text-[#111315] sm:text-4xl lg:text-[44px] leading-[1.05] dark:text-white">
            Workout{" "}
            <span className="text-[#4A7A07] dark:text-[#B8F227]">
              Programs
            </span>
          </h2>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#646C7A] dark:text-[#8E96A4]">
            Structured video progressions coached by verified trainers.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          {/* Minimal Underline Search */}
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search programs..."
              aria-label="Search workout programs"
              className="h-10 w-full border-b border-black/15 bg-transparent pl-6 pr-7 text-sm text-[#111315] placeholder:text-[#5B6370] transition-colors focus:border-[#111315] focus:outline-none dark:border-white/15 dark:text-white dark:placeholder:text-[#8C95A6] dark:focus:border-[#B8F227]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-[#5B6370] hover:text-[#111315] dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {seeAllHref && hasMorePrograms && (
            <Link
              href={seeAllHref}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#111315] hover:border-black/20 sm:self-auto dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:border-white/25"
            >
              See all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Minimal Hairline Category Bar */}
      <div
        role="group"
        aria-label="Filter programs by discipline"
        className="mt-8 flex items-center gap-6 overflow-x-auto border-b border-black/8 dark:border-white/10"
      >
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "relative shrink-0 pb-3.5 text-[13px] font-semibold transition-colors cursor-pointer",
                active
                  ? "text-[#111315] dark:text-white"
                  : "text-[#5B6370] hover:text-[#111315] dark:text-[#8C95A6] dark:hover:text-white"
              )}
            >
              {category}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111315] dark:bg-[#B8F227]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Clean Gallery-Grade Editorial Grid */}
      {visiblePrograms.length === 0 ? (
        <div className="mt-14 py-16 text-center">
          <p className="text-sm font-semibold text-[#111315] dark:text-white">
            {publishedPrograms.length === 0
              ? "No workout programs published yet"
              : "No matching programs"}
          </p>
          {(selectedCategory !== "All" || query) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setQuery("");
              }}
              className="mt-4 rounded-full bg-[#141619] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div
          className={cn(
            "mt-12 grid gap-x-8 gap-y-12",
            isPreviewGrid ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {visiblePrograms.map((program) => {
            const trainerName =
              trainerNames[program.trainer_id] ?? "Repwise Coach";
            const count = lessonCounts[program.id] ?? 0;

            return (
              <Link
                key={program.id}
                href={`/programs/${program.slug}`}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F227] rounded-2xl"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#E8ECF0] dark:bg-[#14181F]">
                  <Image
                    src={program.cover_image_url}
                    alt={program.title}
                    fill
                    unoptimized={
                      program.cover_image_url.startsWith("http") ||
                      program.cover_image_url.startsWith("/api/")
                    }
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <h3 className="inline-flex items-center gap-1.5 text-[18px] font-bold tracking-[-0.02em] text-[#111315] transition-colors group-hover:text-[#4A7A07] dark:text-white dark:group-hover:text-[#B8F227]">
                    <span>{program.title}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-0 -translate-x-1 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                  </h3>

                  <span className="shrink-0 font-mono text-[15px] font-semibold tabular-nums text-[#111315] dark:text-white">
                    {formatCurrency(program.price_cents)}
                  </span>
                </div>

                <p className="mt-1 text-[13px] text-[#646C7A] dark:text-[#8E96A4]">
                  {trainerName} · {program.category}
                  {count > 0 ? ` · ${count} lessons` : ""}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
