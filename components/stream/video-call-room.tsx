"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Camera,
  CameraOff,
  FileText,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/layout/brand-mark";
import {
  DEMO_CLIENT,
  getTrainerById,
  type Booking,
  type Profile,
} from "@/lib/mock-data";
import { usePrototypeStore } from "@/lib/prototype-store";
import { cn, formatDuration } from "@/lib/utils";

export function VideoCallRoom({
  bookingId,
  initialBooking,
  initialTrainer,
}: {
  bookingId: string;
  initialBooking: Booking | null;
  initialTrainer: Profile | null;
}) {
  const router = useRouter();
  const store = usePrototypeStore();
  const booking =
    store.bookings.find((b) => b.id === bookingId) ?? initialBooking;
  const trainer = booking
    ? getTrainerById(booking.trainer_id) ?? initialTrainer
    : initialTrainer;

  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [sessionNotes, setSessionNotes] = useState(
    `• Warm-up: 90/90 hip openers + 2 ramp-up sets\n• Cue: Hold 3-second eccentric & keep weight centered over midfoot\n• Next week target: +5 lbs on working sets`
  );

  useEffect(() => {
    if (!joined) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [joined]);

  function triggerReaction(emoji: string) {
    setFloatingEmoji(emoji);
    setTimeout(() => setFloatingEmoji(null), 1300);
  }

  function handleLeave() {
    toast.success("Left 1-on-1 coaching session.");
    router.push("/dashboard/client");
  }

  if (!booking || !trainer) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0E12] px-4 text-center text-white">
        <BrandMark inverted />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">
          Coaching Session Not Found
        </h1>
        <p className="mt-2 max-w-md text-sm text-white/65">
          We couldn&apos;t find an active 1-on-1 booking for{" "}
          <span className="font-mono text-white/90">{bookingId}</span>.
        </p>
        <Link
          href="/dashboard/client"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#B8F227] px-5 py-2.5 text-xs font-extrabold text-[#111315]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  /* 1. PRE-JOIN GREENROOM */
  if (!joined) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0C0E12] text-white">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <Link href="/" className="hover:opacity-90">
            <BrandMark inverted />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/80 sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[#B8F227] animate-pulse" />
              Stream HD Video Ready
            </span>
            <Link
              href="/dashboard/client"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10">
          <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center">
            {/* Self Camera Preview */}
            <div className="lg:col-span-7 space-y-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-[28px] border border-white/12 bg-[#161A20] shadow-2xl">
                {camOn ? (
                  <>
                    <Image
                      src={DEMO_CLIENT.avatar_url}
                      alt="Your camera preview"
                      fill
                      priority
                      sizes="600px"
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-white/60">
                    <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                      <CameraOff className="h-7 w-7" />
                    </span>
                    <p className="text-sm font-semibold">Camera is turned off</p>
                  </div>
                )}

                <span className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {DEMO_CLIENT.display_name} (You)
                </span>

                {/* Pre-join Controls */}
                <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMicOn((v) => !v)}
                    className={cn(
                      "inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all cursor-pointer",
                      micOn
                        ? "border-white/20 bg-black/60 text-white hover:bg-black/80"
                        : "border-rose-500 bg-rose-600 text-white"
                    )}
                    aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                  >
                    {micOn ? (
                      <Mic className="h-5 w-5" />
                    ) : (
                      <MicOff className="h-5 w-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamOn((v) => !v)}
                    className={cn(
                      "inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all cursor-pointer",
                      camOn
                        ? "border-white/20 bg-black/60 text-white hover:bg-black/80"
                        : "border-rose-500 bg-rose-600 text-white"
                    )}
                    aria-label={camOn ? "Turn off camera" : "Turn on camera"}
                  >
                    {camOn ? (
                      <Camera className="h-5 w-5" />
                    ) : (
                      <CameraOff className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-white/60">
                <span>Camera: Studio FaceTime HD</span>
                <span>Audio: Built-in Mic & Speakers</span>
              </div>
            </div>

            {/* Session Info + Join CTA */}
            <div className="lg:col-span-5 rounded-[28px] border border-white/10 bg-[#14171D] p-7 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227]/15 px-3 py-1 text-xs font-bold text-[#B8F227]">
                  <Sparkles className="h-3.5 w-3.5" />
                  1-on-1 Coaching Room
                </span>
                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
                  Ready to train with {trainer.display_name}?
                </h1>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.04] p-4 border border-white/8">
                <Image
                  src={trainer.avatar_url}
                  alt={trainer.display_name}
                  width={52}
                  height={52}
                  className="h-13 w-13 rounded-2xl object-cover"
                />
                <div>
                  <p className="text-sm font-extrabold text-white">
                    {trainer.display_name}
                  </p>
                  <p className="text-xs text-white/65">{trainer.specialty}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#B8F227]">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {booking.date_label} · {booking.time_label}
                  </p>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold uppercase tracking-wider text-white/45">
                  Session Focus
                </p>
                <p className="leading-relaxed text-white/80">
                  {booking.focus_note}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setJoined(true);
                  toast.success(`Connected to ${trainer.display_name}'s room`);
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#B8F227] text-sm font-extrabold text-[#111315] shadow-[0_12px_32px_-8px_rgba(184,242,39,0.5)] transition-all hover:bg-[#A7E418] active:scale-[0.98] cursor-pointer"
              >
                <Video className="h-4 w-4" />
                Join Coaching Room Now
              </button>

              <p className="text-center font-mono text-[11px] text-white/45">
                CALL ID: {booking.stream_call_id}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 2. ACTIVE 1-ON-1 CALL STAGE */
  return (
    <div className="relative flex min-h-screen flex-col bg-[#090B0E] text-white overflow-hidden">
      {/* Top Floating Room Header */}
      <header className="z-20 flex items-center justify-between px-5 py-3.5 bg-gradient-to-b from-black/75 to-transparent">
        <div className="flex items-center gap-3">
          <BrandMark inverted showText={false} />
          <div>
            <p className="text-sm font-extrabold text-white">
              1-on-1 with {trainer.display_name}
            </p>
            <p className="text-[11px] text-white/65">{booking.focus_note}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 font-mono text-xs font-bold tabular-nums text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#B8F227] animate-pulse" />
            {formatDuration(elapsedSec)}
          </span>
          <span className="hidden rounded-full bg-white/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#B8F227] sm:inline-block">
            1080p HD
          </span>
        </div>
      </header>

      {/* Main Call Stage + Optional Notes Panel */}
      <div className="relative flex flex-1 gap-4 px-4 pb-24 pt-1">
        {/* Coach Main Video Tile */}
        <div className="relative flex-1 overflow-hidden rounded-[28px] border-2 border-[#B8F227]/45 bg-[#14171D] shadow-2xl">
          <Image
            src={trainer.avatar_url}
            alt={trainer.display_name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

          {screenSharing && (
            <div className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full bg-[#B8F227] px-4 py-1.5 text-xs font-extrabold text-[#111315] shadow-lg">
              You are sharing your screen · Form Review Mode
            </div>
          )}

          {floatingEmoji && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-6xl transition-transform duration-300 ease-out scale-110">
              {floatingEmoji}
            </div>
          )}

          {/* Coach Name Tag */}
          <div className="absolute bottom-5 left-5 flex items-center gap-2.5 rounded-full bg-black/60 px-4 py-2 backdrop-blur-md border border-white/10">
            <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#B8F227]" />
            <span className="text-xs font-bold text-white">
              {trainer.display_name} · Coach
            </span>
          </div>

          {/* Floating Self PiP View */}
          <div className="absolute bottom-5 right-5 h-32 w-44 overflow-hidden rounded-2xl border border-white/20 bg-[#1B1F27] shadow-2xl sm:h-40 sm:w-56">
            {camOn ? (
              <Image
                src={DEMO_CLIENT.avatar_url}
                alt="Your self view"
                fill
                sizes="220px"
                className="object-cover object-top"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-white/50">
                <CameraOff className="h-6 w-6" />
              </div>
            )}
            <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
              {!micOn && <MicOff className="h-3 w-3 text-rose-400" />}
              You
            </div>
          </div>
        </div>

        {/* Collapsible Session Notes Sidebar */}
        {notesOpen && (
          <aside className="flex w-80 shrink-0 flex-col rounded-[28px] border border-white/10 bg-[#14171D] p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Coaching Notes
                </h2>
                <p className="text-[11px] text-white/55">
                  Shared live cues & form takeaways
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotesOpen(false)}
                aria-label="Close notes"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              className="mt-4 flex-1 resize-none rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs leading-relaxed text-white/90 focus:border-[#B8F227] focus:outline-none"
            />
          </aside>
        )}
      </div>

      {/* Bottom Floating Stream CallControls Bar */}
      <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/12 bg-[#161920]/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setMicOn((v) => !v)}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              micOn
                ? "bg-white/10 text-white hover:bg-white/20"
                : "bg-rose-600 text-white"
            )}
            aria-label={micOn ? "Mute" : "Unmute"}
          >
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setCamOn((v) => !v)}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              camOn
                ? "bg-white/10 text-white hover:bg-white/20"
                : "bg-rose-600 text-white"
            )}
            aria-label={camOn ? "Camera off" : "Camera on"}
          >
            {camOn ? (
              <Camera className="h-5 w-5" />
            ) : (
              <CameraOff className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setScreenSharing((v) => !v)}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              screenSharing
                ? "bg-[#B8F227] text-[#111315]"
                : "bg-white/10 text-white hover:bg-white/20"
            )}
            aria-label="Toggle screen share"
          >
            <MonitorUp className="h-5 w-5" />
          </button>

          <div className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />

          <div className="hidden items-center gap-1 sm:flex">
            {["🔥", "💪", "👏"].map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => triggerReaction(em)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/8 text-base transition-transform hover:scale-115 hover:bg-white/15 cursor-pointer"
                aria-label={`Send ${em} reaction`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors cursor-pointer",
              notesOpen
                ? "bg-[#B8F227] text-[#111315]"
                : "bg-white/10 text-white hover:bg-white/20"
            )}
          >
            <FileText className="h-4 w-4" />
            Notes
          </button>

          <button
            type="button"
            onClick={handleLeave}
            className="ml-1 inline-flex h-11 items-center gap-2 rounded-full bg-rose-600 px-5 text-xs font-extrabold text-white transition-colors hover:bg-rose-700 cursor-pointer"
          >
            <PhoneOff className="h-4 w-4" />
            End Call
          </button>
        </div>
      </div>
    </div>
  );
}
