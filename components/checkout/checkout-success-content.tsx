"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  PlayCircle,
  ShieldCheck,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { FulfillmentResult } from "@/lib/stripe/fulfill";
import { formatCurrency } from "@/lib/utils";

export function CheckoutSuccessContent({
  result,
  errorMessage,
}: {
  result: FulfillmentResult | null;
  errorMessage: string | null;
}) {
  if (errorMessage || !result) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
        <div className="glass-band w-full rounded-[34px] p-8 text-center space-y-4">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="text-2xl font-extrabold text-[#111315] dark:text-white">
            Checkout Verification Incomplete
          </h1>
          <p className="text-sm text-[#525866] dark:text-[#A1AAB8]">
            {errorMessage || "Unable to locate your checkout session."}
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-6 py-2.5 text-xs font-bold text-white dark:bg-[#B8F227] dark:text-[#111315]"
          >
            Go to Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  const isRefunded =
    result.status === "refunded_conflict" ||
    result.status === "refunded_duplicate";
  const isBooking = result.kind === "booking";

  const formattedScheduled = result.scheduledAt
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(result.scheduledAt))
    : "";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-12">
      <div className="glass-band w-full rounded-[34px] p-7 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <span
            className={`inline-flex h-16 w-16 items-center justify-center rounded-full shadow-lg ${
              isRefunded
                ? "bg-amber-400 text-[#111315]"
                : "bg-[#B8F227] text-[#111315]"
            }`}
          >
            {isRefunded ? (
              <AlertTriangle className="h-8 w-8" />
            ) : (
              <CheckCircle2 className="h-8 w-8" />
            )}
          </span>

          <Badge variant="limeSoft" className="mt-5">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isRefunded ? "Automatic Refund Initiated" : "Stripe Payment Confirmed"}
          </Badge>

          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
            {isRefunded ? (
              "Refund Processed"
            ) : isBooking ? (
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
            {result.message ||
              (isBooking
                ? `Your 60-minute session with ${result.trainerName} is reserved and your Stream video room is ready.`
                : `Full lifetime access to ${result.programTitle} is now active on your account.`)}
          </p>
        </div>

        <div className="mt-7 rounded-[24px] bg-white p-5 border border-black/[0.06] space-y-4 dark:bg-[#171B22] dark:border-white/[0.08]">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] dark:bg-[#222832]">
              <Image
                src={
                  isBooking
                    ? result.trainerAvatar
                    : result.programCover || "/images/program-strength.jpg"
                }
                alt={isBooking ? result.trainerName : result.programTitle || "Program"}
                fill
                sizes="80px"
                unoptimized
                className="object-cover object-top"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A7A07] dark:text-[#B8F227]">
                {isBooking ? "60-Min 1-on-1 Coaching" : "Workout Program"}
              </p>
              <p className="truncate text-base font-extrabold text-[#111315] dark:text-white">
                {isBooking
                  ? `1-on-1 with ${result.trainerName}`
                  : result.programTitle}
              </p>
              {isBooking && formattedScheduled ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#525866] dark:text-[#A1AAB8]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                  {formattedScheduled}
                </p>
              ) : (
                <p className="mt-0.5 text-xs font-medium text-[#525866] dark:text-[#A1AAB8]">
                  Coach: {result.trainerName}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-mono text-lg font-extrabold tabular-nums text-[#111315] dark:text-white">
                {formatCurrency(result.amountCents)}
              </p>
              <p className="text-[11px] font-bold uppercase text-[#4A7A07] dark:text-[#B8F227]">
                {isRefunded ? "Refunded" : "Paid"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3.5 text-xs text-[#5B6370] dark:border-white/[0.08] dark:text-[#8C95A6]">
            <span className="truncate font-mono">
              REF: {result.stripeSessionId}
            </span>
            {result.streamCallId && (
              <span className="font-mono text-[#111315] dark:text-[#E5E9F0]">
                ROOM: {result.streamCallId}
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {isBooking && result.bookingId && !isRefunded ? (
            <Link
              href={`/calls/${result.bookingId}`}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141619] px-5 text-sm font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A7E418]"
            >
              <Video className="h-4 w-4 text-[#B8F227] dark:text-[#111315]" />
              Enter Call Room
            </Link>
          ) : result.programSlug ? (
            <Link
              href={`/programs/${result.programSlug}`}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141619] px-5 text-sm font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A7E418]"
            >
              <PlayCircle className="h-4 w-4 text-[#B8F227] dark:text-[#111315]" />
              Start Watching
            </Link>
          ) : (
            <Link
              href={`/trainers/${result.trainerId}`}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141619] px-5 text-sm font-bold text-white transition-colors hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315]"
            >
              Pick Another Time
            </Link>
          )}

          <Link
            href={`/messages?trainer=${result.trainerId}`}
            className="flex h-12 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold text-[#111315] transition-colors hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <MessageSquare className="h-4 w-4 text-[#4A7A07] dark:text-[#B8F227]" />
            Message {result.trainerName.split(" ")[0]}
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
