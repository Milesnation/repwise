"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  PlayCircle,
  ShieldCheck,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DEMO_CLIENT,
  PROGRAMS,
  TRAINERS,
  getTrainerById,
  type Booking,
} from "@/lib/mock-data";
import {
  enrollPrototypeProgram,
  savePrototypeBooking,
  usePrototypeStore,
} from "@/lib/prototype-store";
import { formatCurrency } from "@/lib/utils";

function slugifyFragment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const store = usePrototypeStore();

  const type = searchParams.get("type") === "booking" ? "booking" : "program";
  const slug = searchParams.get("slug") ?? PROGRAMS[0].slug;
  const bookingIdParam = searchParams.get("bookingId");
  const trainerIdParam = searchParams.get("trainer") ?? TRAINERS[0].id;
  const dateLabelParam = searchParams.get("date") ?? "Tomorrow · Dec 29";
  const slotLabelParam = searchParams.get("slot") ?? "4:00 PM – 5:00 PM";

  const program =
    store.programs.find((p) => p.slug === slug) ?? store.programs[0] ?? PROGRAMS[0];

  const resolvedBooking: Booking | null = useMemo(() => {
    if (type !== "booking") return null;
    if (bookingIdParam) {
      const existing = store.bookings.find((b) => b.id === bookingIdParam);
      if (existing) return existing;
    }
    const trainerForBooking = getTrainerById(trainerIdParam) ?? TRAINERS[0];
    const derivedId =
      bookingIdParam ||
      `bk-${slugifyFragment(trainerForBooking.id.replace(/^trainer-/, ""))}-${slugifyFragment(dateLabelParam)}-${slugifyFragment(slotLabelParam)}`;
    return {
      id: derivedId,
      client_id: DEMO_CLIENT.id,
      client_name: DEMO_CLIENT.display_name,
      client_avatar: DEMO_CLIENT.avatar_url,
      trainer_id: trainerForBooking.id,
      scheduled_at: "2026-12-29T16:00:00Z",
      date_label: dateLabelParam,
      time_label: slotLabelParam,
      duration_minutes: 60,
      price_paid_cents: trainerForBooking.session_rate_cents,
      status: "confirmed",
      stream_call_id: `repwise-booking-${derivedId}`,
      focus_note: "1-on-1 personal coaching session",
    };
  }, [type, bookingIdParam, store.bookings, trainerIdParam, dateLabelParam, slotLabelParam]);

  // Persist enrollment or derived booking into the shared prototype store
  useEffect(() => {
    if (type === "program") {
      enrollPrototypeProgram(program.id);
    } else if (resolvedBooking) {
      const alreadySaved = store.bookings.some((b) => b.id === resolvedBooking.id);
      if (!alreadySaved) {
        savePrototypeBooking(resolvedBooking);
      }
    }
  }, [type, program.id, resolvedBooking, store.bookings]);

  const trainer =
    type === "booking"
      ? getTrainerById(resolvedBooking?.trainer_id ?? trainerIdParam) ?? TRAINERS[0]
      : getTrainerById(program.trainer_id) ?? TRAINERS[0];

  const amountCents =
    type === "booking"
      ? resolvedBooking?.price_paid_cents ?? trainer.session_rate_cents
      : program.price_cents;

  const displayDate = resolvedBooking?.date_label ?? dateLabelParam;
  const displaySlot = resolvedBooking?.time_label ?? slotLabelParam;
  const callRoomHref = resolvedBooking ? `/calls/${resolvedBooking.id}` : "/dashboard/client";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-12">
      <div className="glass-band w-full rounded-[34px] p-7 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#B8F227] text-[#111315] shadow-[0_12px_30px_-8px_rgba(116,178,16,0.55)]">
            <CheckCircle2 className="h-8 w-8" />
          </span>

          <Badge variant="limeSoft" className="mt-5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Payment Confirmed
          </Badge>

          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
            {type === "booking" ? (
              <>
                1-on-1 Session{" "}
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  Confirmed
                </span>
              </>
            ) : (
              <>
                Program{" "}
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  Unlocked
                </span>
              </>
            )}
          </h1>

          <p className="mt-2 max-w-md text-sm text-[#525866] dark:text-[#A1AAB8]">
            {type === "booking"
              ? `Your 60-minute session with ${trainer.display_name} is reserved and your call room is ready.`
              : `Full lifetime access to ${program.title} is active on your account.`}
          </p>
        </div>

        <div className="mt-7 rounded-[24px] bg-white p-5 border border-black/[0.06] space-y-4 dark:bg-[#171B22] dark:border-white/[0.08]">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] dark:bg-[#222832]">
              <Image
                src={
                  type === "booking"
                    ? trainer.avatar_url
                    : program.cover_image_url
                }
                alt={type === "booking" ? trainer.display_name : program.title}
                fill
                sizes="80px"
                className="object-cover object-top"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A7A07] dark:text-[#B8F227]">
                {type === "booking"
                  ? "60-Min 1-on-1 Coaching"
                  : `${program.lessons.length} Video Lessons`}
              </p>
              <p className="truncate text-base font-extrabold text-[#111315] dark:text-white">
                {type === "booking"
                  ? `1-on-1 with ${trainer.display_name}`
                  : program.title}
              </p>
              {type === "booking" ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#525866] dark:text-[#A1AAB8]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                  {displayDate} · {displaySlot}
                </p>
              ) : (
                <p className="mt-0.5 text-xs font-medium text-[#525866] dark:text-[#A1AAB8]">
                  Coach: {trainer.display_name}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-mono text-lg font-extrabold tabular-nums text-[#111315] dark:text-white">
                {formatCurrency(amountCents)}
              </p>
              <p className="text-[11px] font-bold uppercase text-[#4A7A07] dark:text-[#B8F227]">
                Paid
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3.5 text-xs text-[#5B6370] dark:border-white/[0.08] dark:text-[#8C95A6]">
            <span className="font-mono">REF: cs_test_repwise_98a4f2</span>
            {type === "booking" && resolvedBooking && (
              <span className="font-mono text-[#111315] dark:text-[#E5E9F0]">
                {trainer.display_name} · {displayDate} ({resolvedBooking.stream_call_id})
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {type === "booking" ? (
            <Link
              href={callRoomHref}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141619] px-5 text-sm font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A7E418]"
            >
              <Video className="h-4 w-4 text-[#B8F227] dark:text-[#111315]" />
              Enter Call Room
            </Link>
          ) : (
            <Link
              href={`/programs/${program.slug}?enrolled=1`}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141619] px-5 text-sm font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A7E418]"
            >
              <PlayCircle className="h-4 w-4 text-[#B8F227] dark:text-[#111315]" />
              Start Watching
            </Link>
          )}

          <Link
            href={`/messages?trainer=${trainer.id}`}
            className="flex h-12 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold text-[#111315] transition-colors hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <MessageSquare className="h-4 w-4 text-[#4A7A07] dark:text-[#B8F227]" />
            Message {trainer.display_name.split(" ")[0]}
          </Link>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/dashboard/client"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#525866] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
          >
            Go to Client Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
