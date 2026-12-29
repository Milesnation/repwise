"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Dumbbell,
  Film,
  Loader2,
  Lock,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ProgramWithLessons, TrainerPublicProfile } from "@/lib/types";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";

interface ProgramWorkspaceProps {
  program: ProgramWithLessons;
  trainer: TrainerPublicProfile;
  isEnrolled: boolean;
  isOwnerTrainer?: boolean;
  initialCompletedIds: string[];
}

export function ProgramWorkspace({
  program,
  trainer,
  isEnrolled,
  isOwnerTrainer = false,
  initialCompletedIds,
}: ProgramWorkspaceProps) {
  const router = useRouter();
  const lessons = program.lessons;
  const [activeLessonId, setActiveLessonId] = useState<string | null>(
    lessons[0]?.id ?? null
  );
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [mediaError, setMediaError] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isBuying, setIsBuying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const activeLesson =
    (activeLessonId
      ? lessons.find((l) => l.id === activeLessonId)
      : undefined) ??
    lessons[0] ??
    null;

  const isUnlocked = activeLesson
    ? isEnrolled || activeLesson.is_preview
    : false;
  const isCompleted = activeLesson
    ? completedIds.includes(activeLesson.id)
    : false;

  const completionPct =
    lessons.length > 0
      ? Math.round((completedIds.length / lessons.length) * 100)
      : 0;

  const displayDuration =
    mediaDuration && Number.isFinite(mediaDuration) && mediaDuration > 0
      ? Math.round(mediaDuration)
      : activeLesson?.duration_seconds ?? 0;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!isUnlocked && !video.paused) {
      video.pause();
    }
  }, [isUnlocked]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackSpeed;
    video.muted = isMuted;
  }, [playbackSpeed, isMuted, activeLesson?.id]);

  async function handleBuyProgram() {
    if (isBuying) return;
    setIsBuying(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "program", programId: program.id }),
      });

      if (res.status === 401) {
        const returnTo = encodeURIComponent(`/programs/${program.slug}`);
        router.push(`/auth/sign-in?redirectTo=${returnTo}`);
        return;
      }

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        toast.error(payload?.error || "Could not start Stripe Checkout.");
        setIsBuying(false);
        return;
      }

      window.location.href = payload.url;
    } catch {
      toast.error("Network error while starting Stripe Checkout.");
      setIsBuying(false);
    }
  }

  async function togglePlayPause() {
    if (!isUnlocked) return;
    const video = videoRef.current;
    if (!video || mediaError) {
      toast.error("Unable to load video stream for this lesson.");
      return;
    }
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setMediaError(true);
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  }

  function handleSeek(ratio: number) {
    const video = videoRef.current;
    if (!video || !isUnlocked || displayDuration <= 0) return;
    const targetSec = Math.max(
      0,
      Math.min(displayDuration, ratio * displayDuration)
    );
    video.currentTime = targetSec;
    setElapsedSec(Math.round(targetSec));
  }

  function handleFullscreen() {
    const video = videoRef.current;
    if (!video) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (video.requestFullscreen) {
      void video.requestFullscreen();
    }
  }

  async function toggleLessonComplete(lessonId: string) {
    if (!isEnrolled) {
      toast.info("Purchase this program to track lesson completion.");
      return;
    }

    const exists = completedIds.includes(lessonId);
    const nextCompleted = !exists;

    // Optimistic update
    setCompletedIds((prev) =>
      nextCompleted ? [...prev, lessonId] : prev.filter((id) => id !== lessonId)
    );

    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          programId: program.id,
          completed: nextCompleted,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not save progress");
      }
      toast.success(
        nextCompleted
          ? "Lesson completed! Progress saved."
          : "Marked lesson incomplete."
      );
    } catch {
      // Revert optimistic update
      setCompletedIds((prev) =>
        exists ? [...prev, lessonId] : prev.filter((id) => id !== lessonId)
      );
      toast.error("Failed to save progress.");
    }
  }

  function selectLesson(lessonId: string) {
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
    setActiveLessonId(lessonId);
    setElapsedSec(0);
    setMediaDuration(null);
    setMediaError(false);
    setIsPlaying(false);
  }

  const currentIdx = activeLesson
    ? lessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const nextLesson = currentIdx >= 0 ? lessons[currentIdx + 1] : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#4A7A07] dark:text-[#B8F227]">
            {program.category} · {program.level}
          </p>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            {program.title}
          </h1>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-black/8 bg-white px-3.5 py-1.5 text-xs font-bold text-[#111315] sm:self-auto dark:border-white/12 dark:bg-[#171B22] dark:text-white">
          {isEnrolled ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
              Full Access Unlocked
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-[#5B6370]" />
              Free Preview Available
            </>
          )}
        </span>
      </div>

      {/* Main 12-Col Player + Playlist Grid */}
      <div className="grid gap-7 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8 space-y-6">
          {!activeLesson ? (
            <div className="card-elevated flex min-h-[340px] flex-col items-center justify-center rounded-[28px] p-10 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F5F7] text-[#4A7A07] dark:bg-[#1A1F27] dark:text-[#B8F227]">
                <Film className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-[#111315] dark:text-white">
                No lessons published yet
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-[#525866] dark:text-[#A1AAB8]">
                {trainer.display_name} hasn&apos;t uploaded video lessons to
                this program yet. Check back soon or message the coach directly.
              </p>
              {isOwnerTrainer ? (
                <Link
                  href={`/dashboard/trainer/programs/${program.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2.5 text-xs font-bold text-white dark:bg-[#B8F227] dark:text-[#111315]"
                >
                  Add Lessons in Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  href={`/messages?trainer=${trainer.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2.5 text-xs font-bold text-white dark:bg-[#B8F227] dark:text-[#111315]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Message Coach
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-[28px] bg-[#0E1013] shadow-[0_26px_60px_-20px_rgba(17,19,21,0.3)] border border-black/10 dark:border-white/10">
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                {isUnlocked && activeLesson.video_url ? (
                  <video
                    key={activeLesson.id}
                    ref={videoRef}
                    src={activeLesson.video_url}
                    poster={activeLesson.poster_url}
                    playsInline
                    preload="metadata"
                    onClick={() => void togglePlayPause()}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) setMediaDuration(d);
                    }}
                    onTimeUpdate={(e) =>
                      setElapsedSec(Math.floor(e.currentTarget.currentTime))
                    }
                    onError={() => {
                      setMediaError(true);
                      setIsPlaying(false);
                    }}
                    className="h-full w-full object-cover cursor-pointer"
                  />
                ) : (
                  <Image
                    src={activeLesson.poster_url}
                    alt={activeLesson.title}
                    fill
                    priority
                    unoptimized={
                      activeLesson.poster_url.startsWith("http") ||
                      activeLesson.poster_url.startsWith("/api/")
                    }
                    sizes="(max-width: 1024px) 100vw, 760px"
                    className="object-cover blur-md scale-105 opacity-45"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />

                <div className="absolute right-4 top-4">
                  <span className="rounded-full bg-black/55 px-3 py-1 font-mono text-[11px] font-semibold text-white/90 backdrop-blur-md">
                    {activeLesson.position} / {lessons.length}
                  </span>
                </div>

                {isUnlocked ? (
                  mediaError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 p-6 text-center">
                      <p className="text-sm font-bold text-white">
                        Video stream unavailable
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-white/70">
                        Could not load this video stream. Check your network
                        connection or try again.
                      </p>
                    </div>
                  ) : !isPlaying ? (
                    <button
                      type="button"
                      onClick={() => void togglePlayPause()}
                      aria-label="Play lesson"
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#B8F227] text-[#111315] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.48)] transition-transform hover:scale-108 active:scale-95 cursor-pointer"
                    >
                      <Play
                        className="h-6 w-6 fill-current ml-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  ) : null
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/12 text-[#B8F227] backdrop-blur-md border border-white/15">
                      <Lock className="h-6 w-6" />
                    </span>
                    <h2 className="mt-4 text-xl font-extrabold text-white">
                      Unlock Full Program Access
                    </h2>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/75">
                      Lesson 1 is free to preview. Purchase once via Stripe for
                      lifetime HD streaming, progress tracking, and coach chat.
                    </p>
                    <button
                      type="button"
                      disabled={isBuying}
                      onClick={() => void handleBuyProgram()}
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#B8F227] px-6 py-2.5 text-xs font-extrabold text-[#111315] transition-colors hover:bg-[#A8E318] disabled:opacity-60 cursor-pointer"
                    >
                      {isBuying ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                      Buy Program — {formatCurrency(program.price_cents)}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {isUnlocked && (
                  <div className="absolute inset-x-4 bottom-3 space-y-2">
                    <div
                      role="slider"
                      aria-label="Video progress"
                      aria-valuemin={0}
                      aria-valuemax={displayDuration}
                      aria-valuenow={elapsedSec}
                      tabIndex={0}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.max(
                          0,
                          Math.min(1, (e.clientX - rect.left) / rect.width)
                        );
                        handleSeek(ratio);
                      }}
                      onKeyDown={(e) => {
                        if (displayDuration <= 0) return;
                        if (e.key === "ArrowRight") {
                          e.preventDefault();
                          handleSeek(
                            Math.min(1, (elapsedSec + 5) / displayDuration)
                          );
                        } else if (e.key === "ArrowLeft") {
                          e.preventDefault();
                          handleSeek(
                            Math.max(0, (elapsedSec - 5) / displayDuration)
                          );
                        }
                      }}
                      className="group relative h-1.5 w-full rounded-full bg-white/25 cursor-pointer"
                    >
                      <div
                        style={{
                          width: `${displayDuration > 0 ? Math.min(100, (elapsedSec / displayDuration) * 100) : 0}%`,
                        }}
                        className="h-full rounded-full bg-[#B8F227] transition-all"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-white/90">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void togglePlayPause()}
                          className="hover:text-[#B8F227] cursor-pointer"
                          aria-label={isPlaying ? "Pause" : "Play"}
                        >
                          {isPlaying ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          aria-label={isMuted ? "Unmute" : "Mute"}
                          className="hover:text-[#B8F227] cursor-pointer"
                        >
                          {isMuted ? (
                            <VolumeX className="h-4 w-4 text-white/75" />
                          ) : (
                            <Volume2 className="h-4 w-4 text-white/75" />
                          )}
                        </button>
                        <span className="font-mono text-[11px] tabular-nums">
                          {formatDuration(elapsedSec)} /{" "}
                          {formatDuration(displayDuration)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPlaybackSpeed((s) =>
                              s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1
                            )
                          }
                          className="rounded-md bg-white/12 px-2 py-0.5 font-mono text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                        >
                          {playbackSpeed}x
                        </button>
                        <button
                          type="button"
                          onClick={handleFullscreen}
                          aria-label="Toggle fullscreen"
                          className="hover:text-[#B8F227] cursor-pointer ml-1"
                        >
                          <Maximize2 className="h-3.5 w-3.5 text-white/75" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Active Lesson Footer */}
              <div className="flex flex-col gap-4 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:bg-[#12151B]">
                <div>
                  <p className="text-xs font-bold text-[#4A7A07] dark:text-[#B8F227]">
                    Lesson {activeLesson.position}
                    {activeLesson.is_preview ? " · Free Preview" : ""}
                  </p>
                  <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
                    {activeLesson.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#525866] dark:text-[#A1AAB8]">
                    {activeLesson.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant={isCompleted ? "volt" : "outline"}
                    size="sm"
                    onClick={() => void toggleLessonComplete(activeLesson.id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isCompleted ? "Completed" : "Mark Complete"}
                  </Button>
                  {nextLesson && (
                    <Button
                      variant="obsidian"
                      size="sm"
                      onClick={() => selectLesson(nextLesson.id)}
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Program Overview */}
          <div className="glass-band rounded-[28px] p-6 sm:p-7 space-y-6">
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
                About This Program
              </h3>
              <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-pretty text-[#4A515D] dark:text-[#A6AFBE]">
                {program.description}
              </p>
            </div>

            {(program.outcomes.length > 0 || program.equipment.length > 0) && (
              <div className="grid gap-6 border-t border-black/[0.06] pt-6 sm:grid-cols-2 dark:border-white/[0.08]">
                {program.outcomes.length > 0 && (
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5B6370] dark:text-[#8C95A6]">
                      What You Will Build
                    </h4>
                    <ul className="mt-3 space-y-2.5">
                      {program.outcomes.map((outcome) => (
                        <li
                          key={outcome}
                          className="flex items-start gap-2.5 text-sm text-[#111315] dark:text-[#E5E9F0]"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDFBD0] text-[#426C07] dark:bg-[#B8F227]/15 dark:text-[#B8F227]">
                            <Check className="h-3 w-3" />
                          </span>
                          <span>{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {program.equipment.length > 0 && (
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#5B6370] dark:text-[#8C95A6]">
                      Equipment Needed
                    </h4>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {program.equipment.map((eq) => (
                        <span
                          key={eq}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/8 px-3.5 py-1.5 text-xs font-semibold text-[#111315] dark:bg-[#1A1F27] dark:border-white/10 dark:text-[#F4F6F9]"
                        >
                          <Dumbbell className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Purchase Card, Playlist & Coach */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {!isEnrolled && (
            <div className="rounded-[28px] bg-[#141619] p-6 text-white shadow-xl dark:bg-[#171B22] dark:border dark:border-white/12">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-white/70">
                  Lifetime program access
                </span>
                <span className="font-mono text-3xl font-extrabold tabular-nums text-[#B8F227]">
                  {formatCurrency(program.price_cents)}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                All {lessons.length} HD video lessons, progress tracking, and
                direct messaging with {trainer.display_name}.
              </p>
              <button
                type="button"
                disabled={isBuying}
                onClick={() => void handleBuyProgram()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#B8F227] py-3 text-sm font-extrabold text-[#111315] transition-colors hover:bg-[#A7E418] disabled:opacity-60 cursor-pointer"
              >
                {isBuying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Redirecting to Stripe...
                  </>
                ) : (
                  <>
                    Buy Program via Stripe
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* Ordered Lesson Playlist */}
          <div className="card-elevated rounded-[28px] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#111315] dark:text-white">
                Lessons
              </h3>
              <span className="font-mono text-xs font-bold tabular-nums text-[#4A7A07] dark:text-[#B8F227]">
                {isEnrolled ? `${completionPct}%` : `${lessons.length} lessons`}
              </span>
            </div>

            {isEnrolled && lessons.length > 0 && (
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF3] dark:bg-white/10">
                <div
                  style={{ width: `${completionPct}%` }}
                  className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227] transition-all duration-300"
                />
              </div>
            )}

            {lessons.length === 0 ? (
              <p className="mt-4 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                No lessons added yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {lessons.map((lesson) => {
                  const active = lesson.id === activeLesson?.id;
                  const done = completedIds.includes(lesson.id);
                  const locked = !isEnrolled && !lesson.is_preview;

                  return (
                    <div
                      key={lesson.id}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3 transition-all",
                        active
                          ? "border-[#4A7A07] bg-[#F4FDE2] dark:border-[#B8F227]/60 dark:bg-[#B8F227]/10"
                          : "border-black/[0.06] bg-[#F8F9FB] hover:bg-white dark:border-white/[0.06] dark:bg-[#171B22] dark:hover:bg-[#1D222C]"
                      )}
                    >
                      {locked ? (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E5E8EE] text-[#5B6370] dark:bg-white/10 dark:text-[#8C95A6]">
                          <Lock className="h-3 w-3" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void toggleLessonComplete(lesson.id)}
                          aria-label={`Toggle completion for ${lesson.title}`}
                          className={cn(
                            "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer",
                            done
                              ? "border-[#4A7A07] bg-[#B8F227] text-[#111315]"
                              : "border-black/20 bg-white text-transparent hover:border-[#4A7A07] dark:border-white/25 dark:bg-transparent dark:hover:border-[#B8F227]"
                          )}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => selectLesson(lesson.id)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#5B6370] dark:text-[#8C95A6]">
                            {String(lesson.position).padStart(2, "0")}
                          </span>
                          {lesson.is_preview && !isEnrolled && (
                            <span className="rounded-full bg-[#B8F227] px-2 py-0.5 text-[11px] font-bold uppercase text-[#111315]">
                              Preview
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#111315] dark:text-white">
                          {lesson.title}
                        </p>
                      </button>

                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#5B6370] dark:text-[#8C95A6]">
                        {formatDuration(lesson.duration_seconds)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coach Mini-Card */}
          <div className="card-elevated rounded-[26px] p-5">
            <div className="flex items-center gap-3">
              <Image
                src={trainer.avatar_url}
                alt={trainer.display_name}
                width={48}
                height={48}
                unoptimized={
                  trainer.avatar_url.startsWith("http") ||
                  trainer.avatar_url.startsWith("/api/")
                }
                className="h-12 w-12 rounded-2xl object-cover"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#5B6370] dark:text-[#8C95A6]">
                  Program Coach
                </p>
                <Link
                  href={`/trainers/${trainer.id}`}
                  className="truncate text-sm font-extrabold text-[#111315] hover:text-[#4A7A07] dark:text-white dark:hover:text-[#B8F227]"
                >
                  {trainer.display_name}
                </Link>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {isOwnerTrainer ? (
                <>
                  <Link
                    href={`/dashboard/trainer/programs/${program.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-white py-2 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                  >
                    Edit Program
                  </Link>
                  <Link
                    href="/dashboard/trainer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141619] py-2 text-xs font-bold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                  >
                    Trainer Studio
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={`/messages?trainer=${trainer.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-white py-2 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat
                  </Link>
                  <Link
                    href={`/trainers/${trainer.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141619] py-2 text-xs font-bold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                  >
                    Book 1-on-1
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
