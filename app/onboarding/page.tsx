"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  DollarSign,
  Dumbbell,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

const SPECIALTIES = [
  "Strength & Hypertrophy",
  "Mobility & Recovery",
  "Kettlebell & Conditioning",
  "HIIT & Hybrid Endurance",
];

export default function OnboardingPage() {
  const { data: session } = authClient.useSession();

  const [role, setRole] = useState<UserRole>("client");
  const [displayNameInput, setDisplayNameInput] = useState<string | null>(null);
  const [headline, setHeadline] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [sessionRate, setSessionRate] = useState("95");
  const [bio, setBio] = useState("");
  const [avatarUrlInput, setAvatarUrlInput] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", "avatars");
      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: form,
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        toast.error(payload?.error || "Could not upload photo.");
        return;
      }
      setAvatarUrlInput(payload.url);
      toast.success("Profile photo uploaded!");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Upload failed. Please try again."
      );
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  }

  const displayName = displayNameInput ?? session?.user?.name ?? "";
  const avatarUrl = avatarUrlInput ?? session?.user?.image ?? "";

  useEffect(() => {
    if (!session?.user) return;
    let active = true;

    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload?.profile) return;
        const p = payload.profile;
        if (p.role === "trainer" || p.role === "client") setRole(p.role);
        if (p.display_name) setDisplayNameInput(p.display_name);
        if (p.headline) setHeadline(p.headline);
        if (p.specialty) setSpecialty(p.specialty);
        if (p.session_rate_cents > 0) {
          setSessionRate(String(Math.round(p.session_rate_cents / 100)));
        }
        if (p.bio) setBio(p.bio);
        if (p.avatar_url) setAvatarUrlInput(p.avatar_url);
      })
      .catch(() => {
        // Non-fatal: user can fill form cleanly
      });

    return () => {
      active = false;
    };
  }, [session?.user]);

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const rateDollars = Number(sessionRate);
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          display_name: displayName.trim(),
          avatar_url: avatarUrl.trim() || undefined,
          headline: role === "trainer" ? headline.trim() : undefined,
          specialty: role === "trainer" ? specialty : undefined,
          bio: role === "trainer" ? bio.trim() : undefined,
          session_rate_cents:
            role === "trainer" && Number.isFinite(rateDollars)
              ? Math.round(rateDollars * 100)
              : 0,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          typeof payload?.error === "string"
            ? payload.error
            : "Could not save your profile. Please try again.";
        setErrorMessage(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }

      toast.success(
        role === "trainer"
          ? "Trainer profile live! Welcome to Trainer Studio."
          : "Profile ready! Welcome to your training workspace."
      );

      window.location.assign(
        role === "trainer" ? "/dashboard/trainer" : "/dashboard/client"
      );
    } catch {
      const msg = "Network error while saving your profile. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  }

  const previewAvatar =
    avatarUrl ||
    (role === "trainer"
      ? "/images/coach-marcus.jpg"
      : "/images/coach-kenji.jpg");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="glass-band rounded-[34px] p-7 sm:p-10">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            How will you use{" "}
            <span className="text-[#4A7A07] dark:text-[#B8F227]">Repwise?</span>
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#5B6370] dark:text-[#A1AAB8]">
            Pick your role to enter your workspace.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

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
                  disabled={isSubmitting}
                  onClick={() => setRole(option.id)}
                  className={cn(
                    "relative flex flex-col items-start rounded-[24px] border p-5 text-left transition-all cursor-pointer disabled:opacity-60",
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
                        : "text-[#4A7A07] dark:text-[#B8F227]"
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
                  src={previewAvatar}
                  alt="Avatar preview"
                  fill
                  sizes="64px"
                  unoptimized={
                    previewAvatar.startsWith("http") ||
                    previewAvatar.startsWith("/api/")
                  }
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
                  disabled={isSubmitting}
                  value={displayName}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  placeholder="Jordan Ellis"
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              <button
                type="button"
                disabled={isUploadingPhoto || isSubmitting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-2xl border border-black/10 bg-[#F7F8FA] px-4 text-xs font-bold text-[#111315] hover:bg-[#ECEFF3] disabled:opacity-60 cursor-pointer dark:border-white/12 dark:bg-[#1F252F] dark:text-white dark:hover:bg-[#272F3C]"
              >
                {isUploadingPhoto ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {isUploadingPhoto ? "Uploading..." : "Photo"}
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
                      disabled={isSubmitting}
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
                      <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
                      <Input
                        id="ob-rate"
                        type="number"
                        min={20}
                        max={5000}
                        required
                        disabled={isSubmitting}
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
                          disabled={isSubmitting}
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
                    disabled={isSubmitting}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your coaching style and experience..."
                  />
                </div>
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="obsidian"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving profile...
              </>
            ) : (
              <>
                {role === "trainer"
                  ? "Launch Trainer Studio"
                  : "Enter Client Workspace"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
