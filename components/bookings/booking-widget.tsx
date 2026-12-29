"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  STANDARD_TIME_SLOTS,
  cn,
  formatCurrency,
  formatSlotLabel,
  getUpcomingDays,
} from "@/lib/utils";

interface BookingTrainerInfo {
  id: string;
  display_name: string;
  session_rate_cents: number;
}

export function BookingWidget({ trainer }: { trainer: BookingTrainerInfo }) {
  const router = useRouter();
  const days = useMemo(() => getUpcomingDays(7), []);
  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(
    STANDARD_TIME_SLOTS[0]
  );
  const [focusNote, setFocusNote] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchSlots() {
      setLoadingSlots(true);
      try {
        const res = await fetch(
          `/api/bookings/slots?trainerId=${encodeURIComponent(trainer.id)}&date=${encodeURIComponent(selectedDay.isoDate)}`,
          { signal: controller.signal }
        );
        const payload = await res.json().catch(() => ({}));
        if (!active) return;
        const booked = Array.isArray(payload?.bookedSlots)
          ? (payload.bookedSlots as string[])
          : [];
        setBookedSlots(booked);
      } catch {
        if (active) setBookedSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    void fetchSlots();
    return () => {
      active = false;
      controller.abort();
    };
  }, [trainer.id, selectedDay.isoDate]);

  const firstAvailable =
    STANDARD_TIME_SLOTS.find((s) => !bookedSlots.includes(s)) ?? null;

  const effectiveSlot =
    selectedSlot && !bookedSlots.includes(selectedSlot)
      ? selectedSlot
      : firstAvailable;

  async function handleCheckout() {
    if (!effectiveSlot || isCheckingOut) return;
    setIsCheckingOut(true);

    try {
      const scheduledAt = `${selectedDay.isoDate}T${effectiveSlot}:00.000Z`;
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "booking",
          trainerId: trainer.id,
          scheduledAt,
          focusNote: focusNote.trim() || undefined,
        }),
      });

      if (res.status === 401) {
        const returnTo = encodeURIComponent(`/trainers/${trainer.id}`);
        router.push(`/auth/sign-in?redirectTo=${returnTo}`);
        return;
      }

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        toast.error(payload?.error || "Could not start Stripe Checkout.");
        setIsCheckingOut(false);
        return;
      }

      window.location.href = payload.url;
    } catch {
      toast.error("Network error while starting Stripe Checkout.");
      setIsCheckingOut(false);
    }
  }

  return (
    <div className="card-elevated rounded-[28px] p-6 sm:p-7">
      <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] pb-5 dark:border-white/[0.08]">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
            Book 1-on-1 Session
          </h2>
          <p className="mt-0.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
            60-minute live Stream video call (UTC slots)
          </p>
        </div>
        <p className="font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
          {formatCurrency(trainer.session_rate_cents)}
        </p>
      </div>

      {/* Date Picker Strip */}
      <div className="mt-5">
        <span className="text-xs font-semibold text-[#525866] dark:text-[#A1AAB8]">
          Date
        </span>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const active = day.isoDate === selectedDay.isoDate;
            return (
              <button
                key={day.isoDate}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border py-2 text-center transition-all cursor-pointer",
                  active
                    ? "border-[#141619] bg-[#141619] text-white dark:border-[#B8F227] dark:bg-[#B8F227] dark:text-[#111315]"
                    : "border-black/8 bg-[#F7F8FA] text-[#111315] hover:bg-white dark:border-white/10 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:hover:bg-[#222832]"
                )}
              >
                <span
                  className={cn(
                    "text-[11px] font-medium",
                    active
                      ? "text-[#B8F227] dark:text-[#111315]/75"
                      : "text-[#5B6370] dark:text-[#8C95A6]"
                  )}
                >
                  {day.weekday}
                </span>
                <span className="mt-0.5 font-mono text-xs font-bold tabular-nums">
                  {day.dayNum}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Time Slots */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#525866] dark:text-[#A1AAB8]">
            Time (UTC)
          </span>
          {loadingSlots && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#5B6370]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Checking slots...
            </span>
          )}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {STANDARD_TIME_SLOTS.map((slot) => {
            const isBooked = bookedSlots.includes(slot);
            const active = effectiveSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                disabled={isBooked || loadingSlots}
                aria-pressed={active}
                onClick={() => setSelectedSlot(slot)}
                className={cn(
                  "flex items-center justify-between gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 font-mono text-xs font-semibold tabular-nums transition-all",
                  isBooked
                    ? "border-black/5 bg-[#F4F6F8] text-[#5B6370]/70 line-through cursor-not-allowed dark:border-white/5 dark:bg-[#171B22] dark:text-[#8C95A6]/60"
                    : active
                      ? "border-[#4A7A07] bg-[#EDFBD0] text-[#111315] cursor-pointer dark:border-[#B8F227] dark:bg-[#B8F227]/15 dark:text-[#F4F6F9]"
                      : "border-black/8 bg-white text-[#111315] hover:border-black/20 cursor-pointer dark:border-white/10 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:hover:border-white/25"
                )}
              >
                <span>{formatSlotLabel(slot)}</span>
                {isBooked ? (
                  <span className="font-sans text-[11px] font-medium no-underline">
                    Booked
                  </span>
                ) : active ? (
                  <Check className="h-3.5 w-3.5 text-[#426C07] dark:text-[#B8F227]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Note */}
      <div className="mt-5">
        <label
          htmlFor="session-focus"
          className="text-xs font-semibold text-[#525866] dark:text-[#A1AAB8]"
        >
          Goal (optional)
        </label>
        <input
          id="session-focus"
          type="text"
          value={focusNote}
          onChange={(e) => setFocusNote(e.target.value)}
          placeholder="e.g. Squat depth form check"
          className="mt-1.5 h-10 w-full rounded-xl border border-black/10 bg-[#F7F8FA] px-3.5 text-xs text-[#111315] placeholder:text-[#5B6370] focus:border-[#4A7A07] focus:bg-white focus:outline-none focus-visible:outline-none dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#8C95A6] dark:focus:border-[#B8F227] dark:focus:bg-[#1F252F]"
        />
      </div>

      {/* Summary + Stripe Checkout CTA */}
      <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#F4F6F8] px-4 py-3 text-xs dark:bg-[#1A1F27]">
        <span className="font-medium text-[#525866] dark:text-[#A1AAB8]">
          {selectedDay.label} ·{" "}
          <strong className="text-[#111315] dark:text-white">
            {effectiveSlot ? formatSlotLabel(effectiveSlot) : "Unavailable"}
          </strong>
        </span>
        <span className="font-mono font-bold tabular-nums text-[#111315] dark:text-white">
          {formatCurrency(trainer.session_rate_cents)}
        </span>
      </div>

      <Button
        variant="obsidian"
        size="lg"
        disabled={!effectiveSlot || isCheckingOut || loadingSlots}
        onClick={() => void handleCheckout()}
        className="mt-4 w-full"
      >
        {isCheckingOut ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Redirecting to Stripe...
          </>
        ) : (
          <>
            Reserve Session via Stripe
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </div>
  );
}
