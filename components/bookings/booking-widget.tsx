"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BOOKED_SLOTS_BY_TRAINER, type Profile } from "@/lib/mock-data";
import { createPrototypeBooking } from "@/lib/prototype-store";
import {
  STANDARD_TIME_SLOTS,
  cn,
  formatCurrency,
  formatSlotLabel,
  getUpcomingDays,
} from "@/lib/utils";

function formatSlotRange(slot: string): string {
  const [hStr, mStr] = slot.split(":");
  const startHour = Number(hStr);
  const endHour = (startHour + 1) % 24;
  const endSlot = `${String(endHour).padStart(2, "0")}:${mStr}`;
  return `${formatSlotLabel(slot)} – ${formatSlotLabel(endSlot)}`;
}

export function BookingWidget({ trainer }: { trainer: Profile }) {
  const router = useRouter();
  const days = useMemo(() => getUpcomingDays(7), []);
  const [selectedDay, setSelectedDay] = useState(days[0]);
  const [focusNote, setFocusNote] = useState("");

  const bookedSlots =
    BOOKED_SLOTS_BY_TRAINER[trainer.id]?.[selectedDay.isoDate] ?? [];

  const firstAvailable =
    STANDARD_TIME_SLOTS.find((s) => !bookedSlots.includes(s)) ?? null;
  const [selectedSlot, setSelectedSlot] = useState<string | null>(firstAvailable);

  const effectiveSlot =
    selectedSlot && !bookedSlots.includes(selectedSlot)
      ? selectedSlot
      : firstAvailable;

  function handleCheckout() {
    if (!effectiveSlot) return;
    const booking = createPrototypeBooking({
      trainerId: trainer.id,
      isoDate: selectedDay.isoDate,
      slot: effectiveSlot,
      dateLabel: selectedDay.label,
      timeLabel: formatSlotRange(effectiveSlot),
      pricePaidCents: trainer.session_rate_cents,
      focusNote,
    });
    const params = new URLSearchParams({
      type: "booking",
      bookingId: booking.id,
      trainer: trainer.id,
      date: booking.date_label,
      slot: booking.time_label,
    });
    router.push(`/checkout/success?${params.toString()}`);
  }

  return (
    <div className="card-elevated rounded-[28px] p-6 sm:p-7">
      <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] pb-5 dark:border-white/[0.08]">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
            Book 1-on-1 Session
          </h2>
          <p className="mt-0.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
            60-minute live video call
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
                onClick={() => {
                  setSelectedDay(day);
                  const nextBooked =
                    BOOKED_SLOTS_BY_TRAINER[trainer.id]?.[day.isoDate] ?? [];
                  const nextSlot =
                    STANDARD_TIME_SLOTS.find((s) => !nextBooked.includes(s)) ??
                    null;
                  setSelectedSlot(nextSlot);
                }}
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

      {/* Time Slots */}
      <div className="mt-5">
        <span className="text-xs font-semibold text-[#525866] dark:text-[#A1AAB8]">
          Time
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {STANDARD_TIME_SLOTS.map((slot) => {
            const isBooked = bookedSlots.includes(slot);
            const active = effectiveSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                disabled={isBooked}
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
          className="mt-1.5 h-10 w-full rounded-xl border border-black/10 bg-[#F7F8FA] px-3.5 text-xs text-[#111315] placeholder:text-[#5B6370] focus:border-[#4A7A07] focus:bg-white focus:outline-none dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#8C95A6] dark:focus:border-[#B8F227]"
        />
      </div>

      {/* Minimal Summary + CTA */}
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
        disabled={!effectiveSlot}
        onClick={handleCheckout}
        className="mt-4 w-full"
      >
        Reserve Session
        <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
