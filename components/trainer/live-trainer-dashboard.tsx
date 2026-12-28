"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  Edit3,
  MessageSquare,
  Plus,
  Sparkles,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INITIAL_TRAINER_PAYMENTS,
  MONTHLY_EARNINGS_DATA,
  TRAINERS,
  TRAINER_ROSTER,
  getProgramById,
  type Booking,
  type Payment,
} from "@/lib/mock-data";
import {
  savePrototypeBooking,
  usePrototypeStore,
} from "@/lib/prototype-store";
import { cn, formatCurrency } from "@/lib/utils";

type DashboardTab = "overview" | "programs" | "clients";

const SIMULATED_EVENTS: Array<{
  payment: Omit<Payment, "id">;
  booking?: Booking;
}> = [
  {
    payment: {
      payer_name: "Sophia Chen",
      payer_avatar: "/images/coach-maya.jpg",
      trainer_id: "trainer-marcus",
      kind: "program",
      item_title: "Barbell Hypertrophy Blueprint",
      amount_cents: 7900,
      status: "paid",
      created_at_label: "Just now",
    },
  },
  {
    payment: {
      payer_name: "Liam Patel",
      payer_avatar: "/images/coach-kenji.jpg",
      trainer_id: "trainer-marcus",
      kind: "booking",
      item_title: "1-on-1 Coaching Session",
      amount_cents: 9500,
      status: "paid",
      created_at_label: "Just now",
    },
    booking: {
      id: "bk-101",
      client_id: "client-liam",
      client_name: "Liam Patel",
      client_avatar: "/images/coach-kenji.jpg",
      trainer_id: "trainer-marcus",
      scheduled_at: "2026-12-30T14:00:00Z",
      date_label: "Wed · Dec 30",
      time_label: "2:00 PM – 3:00 PM",
      duration_minutes: 60,
      price_paid_cents: 9500,
      status: "confirmed",
      stream_call_id: "repwise-booking-bk-live",
      focus_note: "Upper push mechanics review",
    },
  },
];

export function LiveTrainerDashboard() {
  const trainer = TRAINERS[0];
  const store = usePrototypeStore();
  const trainerPrograms = store.programs.filter(
    (p) => p.trainer_id === trainer.id
  );
  const bookings = store.bookings.filter((b) => b.trainer_id === trainer.id);

  const [tab, setTab] = useState<DashboardTab>("overview");
  const [payments, setPayments] = useState<Payment[]>(INITIAL_TRAINER_PAYMENTS);
  const [liveBoostCents, setLiveBoostCents] = useState(0);
  const [simIndex, setSimIndex] = useState(0);
  const [pulseHighlight, setPulseHighlight] = useState(false);

  const totalEarningsCents = 482000 + liveBoostCents;
  const maxBar = Math.max(
    ...MONTHLY_EARNINGS_DATA.map((d, i) =>
      i === MONTHLY_EARNINGS_DATA.length - 1
        ? d.revenue + liveBoostCents / 100
        : d.revenue
    )
  );

  function simulateLiveSale() {
    const sample = SIMULATED_EVENTS[simIndex % SIMULATED_EVENTS.length];
    const newPayment: Payment = {
      ...sample.payment,
      id: `pay-live-${simIndex + 10}`,
    };
    setPayments((prev) => [newPayment, ...prev]);
    setLiveBoostCents((prev) => prev + newPayment.amount_cents);
    if (sample.booking) {
      const liveId = `bk-live-${simIndex + 10}`;
      savePrototypeBooking({
        ...sample.booking,
        id: liveId,
        stream_call_id: `repwise-booking-${liveId}`,
      });
    }
    setSimIndex((i) => i + 1);
    setPulseHighlight(true);
    setTimeout(() => setPulseHighlight(false), 1800);
    toast.success(
      `${newPayment.payer_name} paid ${formatCurrency(newPayment.amount_cents)}`
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Badge variant="live">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B8F227] animate-pulse" />
            Live Sync
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
            Trainer{" "}
            <span className="text-[#5D940D] dark:text-[#B8F227]">Studio</span>
          </h1>
          <p className="text-sm text-[#767E8C] dark:text-[#A1AAB8]">
            {trainer.display_name} · {trainer.specialty}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="volt" size="sm" onClick={simulateLiveSale}>
            <Sparkles className="h-3.5 w-3.5" />
            Simulate Live Sale
          </Button>
          <Link
            href="/dashboard/trainer/programs/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#141619] px-5 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
          >
            <Plus className="h-4 w-4 text-[#B8F227] dark:text-[#426C07]" />
            New Program
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className={cn(
            "card-elevated rounded-[22px] p-5 transition-all duration-500",
            pulseHighlight &&
              "ring-2 ring-[#B8F227] bg-[#F8FEEB] dark:bg-[#1B2412]"
          )}
        >
          <p className="text-xs font-medium text-[#767E8C] dark:text-[#A1AAB8]">
            December Revenue
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <p className="font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
              {formatCurrency(totalEarningsCents)}
            </p>
            <span className="font-mono text-xs font-bold text-[#5D940D] dark:text-[#B8F227]">
              +15%
            </span>
          </div>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#767E8C] dark:text-[#A1AAB8]">
            Active Clients
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {TRAINER_ROSTER.length + simIndex}
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#767E8C] dark:text-[#A1AAB8]">
            Upcoming 1-on-1s
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {bookings.length}
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#767E8C] dark:text-[#A1AAB8]">
            Programs
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {trainerPrograms.length}
          </p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 border border-black/8 dark:bg-[#171B22] dark:border-white/10">
        {(
          [
            { id: "overview" as const, label: "Overview" },
            {
              id: "programs" as const,
              label: `Programs (${trainerPrograms.length})`,
            },
            {
              id: "clients" as const,
              label: `Clients (${TRAINER_ROSTER.length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
              tab === item.id
                ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                : "text-[#525866] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-7 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-band rounded-[26px] p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Monthly Revenue
                </h2>
                <span className="text-xs text-[#767E8C] dark:text-[#7B8494]">
                  Last 6 months
                </span>
              </div>

              <div className="mt-6 grid h-44 grid-cols-6 items-end gap-3 sm:gap-5 pt-4">
                {MONTHLY_EARNINGS_DATA.map((bar, idx) => {
                  const isCurrent = idx === MONTHLY_EARNINGS_DATA.length - 1;
                  const amount = isCurrent
                    ? bar.revenue + liveBoostCents / 100
                    : bar.revenue;
                  const heightPct = Math.max(
                    18,
                    Math.round((amount / maxBar) * 100)
                  );

                  return (
                    <div
                      key={bar.month}
                      className="flex h-full flex-col items-center justify-end gap-2"
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#767E8C] dark:text-[#A1AAB8]">
                        ${Math.round(amount).toLocaleString()}
                      </span>
                      <div className="relative flex w-full flex-1 items-end justify-center">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={cn(
                            "w-full max-w-[44px] rounded-2xl transition-all duration-500",
                            isCurrent
                              ? "bg-[#B8F227]"
                              : "bg-[#E6E9EE] dark:bg-white/12"
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          isCurrent
                            ? "text-[#111315] dark:text-white"
                            : "text-[#767E8C] dark:text-[#7B8494]"
                        )}
                      >
                        {bar.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#111315] dark:text-white">
                Upcoming 1-on-1 Sessions
              </h2>

              <div className="space-y-3">
                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-3 rounded-2xl bg-[#F7F8FA] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#1A1F27]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Image
                        src={booking.client_avatar}
                        alt={booking.client_name}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111315] dark:text-white">
                          {booking.client_name}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                          <CalendarClock className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
                          {booking.date_label} · {booking.time_label}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href="/messages"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/8 bg-white text-[#525866] hover:text-[#111315] dark:border-white/12 dark:bg-[#12151B] dark:text-[#A1AAB8] dark:hover:text-white"
                        aria-label={`Message ${booking.client_name}`}
                      >
                        <MessageSquare className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/calls/${booking.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#141619] px-4 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315] dark:hover:bg-[#A7E418]"
                      >
                        <Video className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#111315]" />
                        Join Call
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Recent Sales
                </h2>
                <span className="h-2 w-2 rounded-full bg-[#9AE018] animate-pulse ring-4 ring-[#EDFBD0] dark:ring-[#B8F227]/20" />
              </div>

              <div className="space-y-2.5">
                {payments.map((payment, idx) => (
                  <div
                    key={payment.id}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-all",
                      idx === 0 && payment.created_at_label === "Just now"
                        ? "bg-[#F5FDE3] ring-1 ring-[#9AE018] dark:bg-[#B8F227]/12 dark:ring-[#B8F227]/60"
                        : "bg-[#F7F8FA] dark:bg-[#1A1F27]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Image
                        src={payment.payer_avatar}
                        alt={payment.payer_name}
                        width={36}
                        height={36}
                        className="h-9 w-9 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#111315] dark:text-white">
                          {payment.payer_name}
                        </p>
                        <p className="truncate text-[11px] text-[#767E8C] dark:text-[#A1AAB8]">
                          {payment.item_title}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-bold tabular-nums text-[#426C07] dark:text-[#B8F227]">
                        +{formatCurrency(payment.amount_cents)}
                      </p>
                      <p className="text-[10px] text-[#767E8C] dark:text-[#7B8494]">
                        {payment.created_at_label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "programs" && (
        <div className="grid gap-5 md:grid-cols-2">
          {trainerPrograms.map((program) => (
            <div
              key={program.id}
              className="card-elevated overflow-hidden rounded-[24px] p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-40 dark:bg-[#1A1F27]">
                  <Image
                    src={program.cover_image_url}
                    alt={program.title}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#5D940D] dark:text-[#B8F227]">
                    {program.category} ·{" "}
                    {program.published ? "Published" : "Draft"}
                  </p>
                  <h3 className="text-base font-bold text-[#111315] dark:text-white">
                    {program.title}
                  </h3>
                  <p className="font-mono text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                    {formatCurrency(program.price_cents)} ·{" "}
                    {program.lessons.length} lessons · {program.enrolled_count}{" "}
                    enrolled
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-black/[0.05] pt-3 dark:border-white/[0.08]">
                <Link
                  href={`/programs/${program.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#767E8C] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
                >
                  Preview
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/dashboard/trainer/programs/${program.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                  Edit Lessons
                </Link>
              </div>
            </div>
          ))}

          <Link
            href="/dashboard/trainer/programs/new"
            className="flex min-h-[180px] flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-black/12 bg-white/55 p-6 text-center transition-all hover:border-[#5D940D] hover:bg-white dark:border-white/15 dark:bg-[#12151B]/60 dark:hover:border-[#B8F227] dark:hover:bg-[#171B22]"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B8F227] text-[#111315]">
              <Plus className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-bold text-[#111315] dark:text-white">
              New Workout Program
            </p>
          </Link>
        </div>
      )}

      {tab === "clients" && (
        <div className="card-elevated overflow-hidden rounded-[26px]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.06] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#767E8C] dark:border-white/[0.08] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                <tr>
                  <th className="px-6 py-3.5">Athlete</th>
                  <th className="px-6 py-3.5">Program</th>
                  <th className="px-6 py-3.5">Progress</th>
                  <th className="px-6 py-3.5 text-right">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                {TRAINER_ROSTER.map((enr) => {
                  const prog = getProgramById(enr.program_id)!;
                  const pct = Math.round(
                    (enr.completed_lesson_ids.length / prog.lessons.length) *
                      100
                  );
                  return (
                    <tr
                      key={enr.id}
                      className="transition-colors hover:bg-[#FAFBFC] dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Image
                            src={enr.client_avatar}
                            alt={enr.client_name}
                            width={34}
                            height={34}
                            className="h-8 w-8 rounded-full object-cover"
                          />
                          <span className="font-semibold text-[#111315] dark:text-white">
                            {enr.client_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-[#525866] dark:text-[#A1AAB8]">
                        {prog.title}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ECEFF3] dark:bg-white/10">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227]"
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#767E8C] dark:text-[#A1AAB8]">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href="/messages"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#525866] hover:bg-[#141619] hover:text-[#B8F227] dark:bg-[#1A1F27] dark:text-[#A1AAB8] dark:hover:bg-[#B8F227] dark:hover:text-[#111315]"
                          aria-label={`Message ${enr.client_name}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
