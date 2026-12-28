"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  DollarSign,
  Dumbbell,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/mock-data";

const SPECIALTIES = [
  "Strength & Hypertrophy",
  "Mobility & Recovery",
  "Kettlebell & Conditioning",
  "HIIT & Hybrid Endurance",
];

export default function OnboardingPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("client");
  const [displayName, setDisplayName] = useState("Jordan Ellis");
  const [headline, setHeadline] = useState(
    "Strength & Hypertrophy Coach · CSCS Certified"
  );
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [sessionRate, setSessionRate] = useState("95");
  const [bio, setBio] = useState(
    "Helping busy athletes build lean muscle, resilient joints, and consistent weekly training blocks."
  );

  function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    toast.success(
      role === "trainer"
        ? "Trainer profile live! Welcome to Trainer Studio."
        : "Profile ready! Welcome to your training workspace."
    );
    router.push(
      role === "trainer" ? "/dashboard/trainer" : "/dashboard/client"
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="glass-band rounded-[34px] p-7 sm:p-10">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            How will you use{" "}
            <span className="text-[#5D940D] dark:text-[#B8F227]">Repwise?</span>
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#767E8C] dark:text-[#A1AAB8]">
            Pick your role to enter your workspace.
          </p>
        </div>

        <form onSubmit={handleComplete} className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                {
                  id: "client" as const,
                  title: "I'm here to train",
                  subtitle: "Client",
                  desc: "Follow video programs and book 1-on-1 coaching.",
                  icon: Dumbbell,
                },
                {
                  id: "trainer" as const,
                  title: "I'm a personal trainer",
                  subtitle: "Trainer",
                  desc: "Publish programs, coach clients, and track revenue.",
                  icon: Award,
                },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const active = role === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setRole(option.id)}
                  className={cn(
                    "relative flex flex-col items-start rounded-[24px] border p-5 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#141619] bg-[#141619] text-white shadow-[0_16px_36px_-14px_rgba(17,19,21,0.5)] dark:border-[#B8F227] dark:bg-[#1E242E]"
                      : "border-black/10 bg-white text-[#111315] hover:border-black/25 dark:border-white/10 dark:bg-[#171B22] dark:text-white dark:hover:border-white/25"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex h-11 w-11 items-center justify-center rounded-2xl",
                        active
                          ? "bg-[#B8F227] text-[#111315]"
                          : "bg-[#F3F5F7] text-[#111315] dark:bg-[#222832] dark:text-white"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 items-center justify-center rounded-full border",
                        active
                          ? "border-[#B8F227] bg-[#B8F227] text-[#111315]"
                          : "border-black/15 dark:border-white/20"
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </div>

                  <p
                    className={cn(
                      "mt-4 text-[11px] font-bold uppercase tracking-wider",
                      active
                        ? "text-[#B8F227]"
                        : "text-[#5D940D] dark:text-[#B8F227]"
                    )}
                  >
                    {option.subtitle}
                  </p>
                  <h2 className="mt-0.5 text-lg font-extrabold tracking-tight">
                    {option.title}
                  </h2>
                  <p
                    className={cn(
                      "mt-1.5 text-xs leading-relaxed",
                      active
                        ? "text-white/75"
                        : "text-[#525866] dark:text-[#A1AAB8]"
                    )}
                  >
                    {option.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-[24px] bg-white p-5 sm:p-6 border border-black/[0.06] space-y-5 dark:bg-[#171B22] dark:border-white/[0.08]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1F252F]">
                <Image
                  src={
                    role === "trainer"
                      ? "/images/coach-marcus.jpg"
                      : "/images/coach-kenji.jpg"
                  }
                  alt="Avatar preview"
                  fill
                  sizes="64px"
                  className="object-cover object-top"
                />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="ob-name"
                  className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                >
                  Display Name
                </label>
                <Input
                  id="ob-name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.info("ImageKit avatar upload activates in Phase 5")
                }
                className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-2xl border border-black/10 bg-[#F7F8FA] px-4 text-xs font-bold text-[#111315] hover:bg-[#ECEFF3] cursor-pointer dark:border-white/12 dark:bg-[#1F252F] dark:text-white dark:hover:bg-[#272F3C]"
              >
                <Upload className="h-3.5 w-3.5" />
                Photo
              </button>
            </div>

            {role === "trainer" && (
              <div className="space-y-4 border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="ob-headline"
                      className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                    >
                      Coaching Headline
                    </label>
                    <Input
                      id="ob-headline"
                      required
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. Strength & Mobility Coach · CSCS"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ob-rate"
                      className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                    >
                      1-on-1 Rate (60 min)
                    </label>
                    <div className="relative">
                      <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8C]" />
                      <Input
                        id="ob-rate"
                        type="number"
                        min={20}
                        max={500}
                        required
                        value={sessionRate}
                        onChange={(e) => setSessionRate(e.target.value)}
                        className="pl-8 font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]">
                    Primary Specialty
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SPECIALTIES.map((item) => {
                      const active = specialty === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setSpecialty(item)}
                          className={cn(
                            "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                            active
                              ? "bg-[#B8F227] text-[#111315]"
                              : "bg-[#F3F5F7] text-[#525866] hover:text-[#111315] dark:bg-[#222832] dark:text-[#A1AAB8] dark:hover:text-white"
                          )}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ob-bio"
                    className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                  >
                    Coach Bio
                  </label>
                  <Textarea
                    id="ob-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your coaching style and experience..."
                  />
                </div>
              </div>
            )}
          </div>

          <Button type="submit" variant="obsidian" size="lg" className="w-full">
            {role === "trainer"
              ? "Launch Trainer Studio"
              : "Enter Client Workspace"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
