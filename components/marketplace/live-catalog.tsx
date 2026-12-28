"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  getTrainerById,
  type ProgramCategory,
} from "@/lib/mock-data";
import { usePrototypeStore } from "@/lib/prototype-store";
import { cn, formatCurrency } from "@/lib/utils";

const CATEGORIES: Array<"All" | ProgramCategory> = [
  "All",
  "Strength",
  "Mobility",
  "Conditioning",
  "HIIT",
];

export function LiveCatalog() {
  const store = usePrototypeStore();
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ProgramCategory
  >("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.programs.filter((program) => {
      if (!program.published) return false;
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
  }, [store.programs, selectedCategory, query]);

  return (
    <section id="programs" className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="glass-band rounded-[32px] p-6 sm:p-8 lg:p-10">
        {/* Clean Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <Badge variant="live">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B8F227] animate-pulse" />
              Live Catalog
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl leading-[1.08]">
              Workout{" "}
              <span className="text-[#5D940D] dark:text-[#B8F227]">
                Programs
              </span>
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search programs..."
              aria-label="Search workout programs"
              className="h-10 w-full rounded-full border border-black/8 bg-white pl-10 pr-4 text-sm text-[#111315] placeholder:text-[#767E8C] focus:border-[#5D940D] focus:outline-none focus:ring-2 focus:ring-[#B8F227]/45 dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#7B8494] dark:focus:border-[#B8F227]"
            />
          </div>
        </div>

        {/* Minimal Category Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                    : "bg-white text-[#525866] border border-black/8 hover:text-[#111315] dark:bg-[#1A1F27] dark:text-[#A1AAB8] dark:border-white/10 dark:hover:text-white"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Clean Editorial Program Grid */}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-black/12 bg-white/70 p-12 text-center dark:border-white/15 dark:bg-[#171B22]">
            <p className="text-sm font-bold text-[#111315] dark:text-white">
              No matching programs
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setQuery("");
              }}
              className="mt-3 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white dark:bg-[#F4F6F9] dark:text-[#111315] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((program) => {
              const trainer = getTrainerById(program.trainer_id);

              return (
                <Link
                  key={program.id}
                  href={`/programs/${program.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[24px] bg-white border border-black/[0.06] shadow-[0_8px_24px_-12px_rgba(17,19,21,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-16px_rgba(17,19,21,0.12)] dark:bg-[#171B22] dark:border-white/[0.08] dark:hover:border-white/[0.16]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAECEF] dark:bg-[#1F242E]">
                    <Image
                      src={program.cover_image_url}
                      alt={program.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold text-[#5D940D] dark:text-[#B8F227]">
                        {program.category} · {program.level}
                      </p>
                      <h3 className="mt-1.5 text-[16px] font-bold tracking-[-0.02em] text-[#111315] group-hover:text-[#4F800A] transition-colors dark:text-white dark:group-hover:text-[#B8F227]">
                        {program.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                        {trainer?.display_name} · {program.lessons.length}{" "}
                        lessons
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-black/[0.05] pt-3.5 dark:border-white/[0.08]">
                      <span className="font-mono text-sm font-extrabold tabular-nums text-[#111315] dark:text-white">
                        {formatCurrency(program.price_cents)}
                      </span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#111315] transition-all duration-200 group-hover:bg-[#141619] group-hover:text-[#B8F227] dark:bg-[#222832] dark:text-white dark:group-hover:bg-[#B8F227] dark:group-hover:text-[#111315]">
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
    </section>
  );
}
