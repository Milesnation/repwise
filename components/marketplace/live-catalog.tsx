"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Search, X } from "lucide-react";
import { getTrainerById, type ProgramCategory } from "@/lib/mock-data";
import { usePrototypeStore } from "@/lib/prototype-store";
import { cn, formatCurrency } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

const CATEGORIES: Array<"All" | ProgramCategory> = [
  "All",
  "Strength",
  "Mobility",
  "Conditioning",
  "HIIT",
];

export function LiveCatalog() {
  const store = usePrototypeStore();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ProgramCategory
  >("All");
  const [query, setQuery] = useState("");

  const publishedPrograms = useMemo(
    () => store.programs.filter((program) => program.published),
    [store.programs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedPrograms.filter((program) => {
      if (selectedCategory !== "All" && program.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const trainer = getTrainerById(program.trainer_id);
      return (
        program.title.toLowerCase().includes(q) ||
        program.category.toLowerCase().includes(q) ||
        (trainer?.display_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [publishedPrograms, selectedCategory, query]);

  // Keep downstream ScrollTrigger positions accurate when filtered rows change height
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [filtered.length, selectedCategory, query]);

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
            <span className="text-[#4A7A07] dark:text-[#B8F227]">Programs</span>
          </h2>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#646C7A] dark:text-[#8E96A4]">
            Structured video progressions coached by verified trainers.
          </p>
        </div>

        {/* Minimal Underline Search */}
        <div className="relative w-full sm:w-64">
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

      {/* Clean Gallery-Grade 2-Column Editorial Grid (Untouched Photography, Zero Overlays) */}
      {filtered.length === 0 ? (
        <div className="mt-14 py-16 text-center">
          <p className="text-sm font-semibold text-[#111315] dark:text-white">
            No matching programs
          </p>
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
        </div>
      ) : (
        <div className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-2">
          {filtered.map((program) => {
            const trainer = getTrainerById(program.trainer_id);

            return (
              <Link
                key={program.id}
                href={`/programs/${program.slug}`}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F227] rounded-2xl"
              >
                {/* Untouched Full-Bleed Architectural Photograph */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#E8ECF0] dark:bg-[#14181F]">
                  <Image
                    src={program.cover_image_url}
                    alt={program.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                {/* Two Quiet Editorial Lines Below Image */}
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
                  {trainer?.display_name} · {program.category} ·{" "}
                  {program.lessons.length} lessons
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
