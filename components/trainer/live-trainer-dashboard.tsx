"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useLiveQuery } from "@neon/realtime-react";
import {
  ArrowUpRight,
  CalendarClock,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Plus,
  Radio,
  ShieldCheck,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useRealtimeReady } from "@/components/layout/realtime-root";
import type {
  BookingRow,
  EnrollmentRow,
  PaymentRow,
  ProgramRow,
} from "@/lib/db/schema";
import { cn, formatCurrency } from "@/lib/utils";

type DashboardTab = "overview" | "programs" | "clients";

interface ClientSummary {
  id: string;
  display_name: string;
  email: string;
  avatar_url: string;
}

interface LiveTrainerDashboardProps {
  trainer: {
    id: string;
    display_name: string;
    specialty: string;
    session_rate_cents: number;
  };
  isAdmin: boolean;
  initialPayments: PaymentRow[];
  initialBookings: BookingRow[];
  initialEnrollments: EnrollmentRow[];
  sealedPayments: SealedLiveQuery<PaymentRow> | null;
  sealedBookings: SealedLiveQuery<BookingRow> | null;
  sealedEnrollments: SealedLiveQuery<EnrollmentRow> | null;
  initialPrograms: ProgramRow[];
  lessonCounts: Record<string, number>;
  completedCounts: Record<string, number>;
  clientsById: Record<string, ClientSummary>;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatShortDate(value: Date | string): string {
  const date = toDate(value);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTimeRange(value: Date | string, durationMinutes: number): string {
  const start = toDate(value);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${fmt(start)} – ${fmt(end)}`;
}

function formatRelativeTime(value: Date | string): string {
  const diffMs = Date.now() - toDate(value).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return toDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function buildMonthlyRevenue(payments: readonly PaymentRow[]) {
  const now = new Date();
  const buckets: Array<{
    key: string;
    month: string;
    revenueCents: number;
  }> = [];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      month: d.toLocaleDateString("en-US", { month: "short" }),
      revenueCents: 0,
    });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const p of payments) {
    if (p.status !== "paid") continue;
    const d = toDate(p.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.revenueCents += p.amount_cents;
    }
  }

  return buckets;
}

async function renewTrainerStream<T>(
  userId: string,
  stream: "payments" | "bookings" | "enrollments"
): Promise<SealedLiveQuery<T>> {
  const res = await fetch("/api/realtime/trainer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, stream }),
  });
  if (res.status === 401) {
    window.location.reload();
    throw new Error("Session changed; reloading dashboard");
  }
  if (!res.ok) {
    throw new Error(`Could not refresh ${stream} stream (${res.status})`);
  }
  return (await res.json()) as SealedLiveQuery<T>;
}

function LiveTrainerRealtimeBridge(
  props: LiveTrainerDashboardProps & {
    sealedPayments: SealedLiveQuery<PaymentRow>;
    sealedBookings: SealedLiveQuery<BookingRow>;
    sealedEnrollments: SealedLiveQuery<EnrollmentRow>;
  }
) {
  const [paymentsQuery] = useState(props.sealedPayments);
  const [bookingsQuery] = useState(props.sealedBookings);
  const [enrollmentsQuery] = useState(props.sealedEnrollments);

  const refreshPayments = useCallback(
    () => renewTrainerStream<PaymentRow>(props.trainer.id, "payments"),
    [props.trainer.id]
  );
  const refreshBookings = useCallback(
    () => renewTrainerStream<BookingRow>(props.trainer.id, "bookings"),
    [props.trainer.id]
  );
  const refreshEnrollments = useCallback(
    () => renewTrainerStream<EnrollmentRow>(props.trainer.id, "enrollments"),
    [props.trainer.id]
  );

  const paymentsLive = useLiveQuery(paymentsQuery, {
    initialData: props.initialPayments,
    refreshQuery: refreshPayments,
  });
  const bookingsLive = useLiveQuery(bookingsQuery, {
    initialData: props.initialBookings,
    refreshQuery: refreshBookings,
  });
  const enrollmentsLive = useLiveQuery(enrollmentsQuery, {
    initialData: props.initialEnrollments,
    refreshQuery: refreshEnrollments,
  });

  const liveActive =
    paymentsLive.status === "live" ||
    bookingsLive.status === "live" ||
    enrollmentsLive.status === "live";

  return (
    <TrainerDashboardView
      trainer={props.trainer}
      isAdmin={props.isAdmin}
      payments={paymentsLive.data ?? props.initialPayments}
      bookings={bookingsLive.data ?? props.initialBookings}
      enrollments={enrollmentsLive.data ?? props.initialEnrollments}
      initialPrograms={props.initialPrograms}
      lessonCounts={props.lessonCounts}
      completedCounts={props.completedCounts}
      clientsById={props.clientsById}
      liveActive={liveActive}
    />
  );
}

export function LiveTrainerDashboard(props: LiveTrainerDashboardProps) {
  const realtimeReady = useRealtimeReady();

  if (
    realtimeReady &&
    props.sealedPayments &&
    props.sealedBookings &&
    props.sealedEnrollments
  ) {
    return (
      <LiveTrainerRealtimeBridge
        key={`${props.sealedPayments.queryFingerprint}-${props.sealedBookings.queryFingerprint}`}
        {...props}
        sealedPayments={props.sealedPayments}
        sealedBookings={props.sealedBookings}
        sealedEnrollments={props.sealedEnrollments}
      />
    );
  }

  return (
    <TrainerDashboardView
      trainer={props.trainer}
      isAdmin={props.isAdmin}
      payments={props.initialPayments}
      bookings={props.initialBookings}
      enrollments={props.initialEnrollments}
      initialPrograms={props.initialPrograms}
      lessonCounts={props.lessonCounts}
      completedCounts={props.completedCounts}
      clientsById={props.clientsById}
      liveActive={false}
    />
  );
}

function TrainerDashboardView({
  trainer,
  isAdmin,
  payments,
  bookings,
  enrollments,
  initialPrograms,
  lessonCounts,
  completedCounts,
  clientsById,
  liveActive,
}: {
  trainer: LiveTrainerDashboardProps["trainer"];
  isAdmin: boolean;
  payments: readonly PaymentRow[];
  bookings: readonly BookingRow[];
  enrollments: readonly EnrollmentRow[];
  initialPrograms: ProgramRow[];
  lessonCounts: Record<string, number>;
  completedCounts: Record<string, number>;
  clientsById: Record<string, ClientSummary>;
  liveActive: boolean;
}) {
  const [tab, setTab] = useState<DashboardTab>("overview");
  const [trainerPrograms, setTrainerPrograms] =
    useState<ProgramRow[]>(initialPrograms);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pulseHighlight, setPulseHighlight] = useState(false);

  const prevPaymentCountRef = useRef(payments.length);

  useEffect(() => {
    if (payments.length > prevPaymentCountRef.current) {
      const latest = payments[0];
      if (latest) {
        const payer = clientsById[latest.payer_id]?.display_name ?? "A client";
        toast.success(
          `${payer} paid ${formatCurrency(latest.amount_cents)}`
        );
      }
      const startTimer = window.setTimeout(() => setPulseHighlight(true), 0);
      const clearTimer = window.setTimeout(() => setPulseHighlight(false), 1800);
      prevPaymentCountRef.current = payments.length;
      return () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(clearTimer);
      };
    }
    prevPaymentCountRef.current = payments.length;
  }, [payments, clientsById]);

  const programsById = useMemo(
    () => Object.fromEntries(trainerPrograms.map((p) => [p.id, p])),
    [trainerPrograms]
  );

  const enrollmentCountByProgram = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const enr of enrollments) {
      counts[enr.program_id] = (counts[enr.program_id] ?? 0) + 1;
    }
    return counts;
  }, [enrollments]);

  const paidPayments = useMemo(
    () => payments.filter((p) => p.status === "paid"),
    [payments]
  );

  const totalRevenueCents = useMemo(
    () => paidPayments.reduce((sum, p) => sum + p.amount_cents, 0),
    [paidPayments]
  );

  const activeClientCount = useMemo(() => {
    const ids = new Set<string>();
    for (const e of enrollments) ids.add(e.client_id);
    for (const b of bookings) {
      if (b.status !== "cancelled") ids.add(b.client_id);
    }
    return ids.size;
  }, [enrollments, bookings]);

  const upcomingBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "confirmed")
        .slice()
        .sort(
          (a, b) =>
            toDate(a.scheduled_at).getTime() - toDate(b.scheduled_at).getTime()
        ),
    [bookings]
  );

  const monthlyRevenue = useMemo(
    () => buildMonthlyRevenue(payments),
    [payments]
  );
  const maxMonthCents = Math.max(
    100,
    ...monthlyRevenue.map((b) => b.revenueCents)
  );

  async function togglePublished(program: ProgramRow) {
    setTogglingId(program.id);
    try {
      const res = await fetch(`/api/programs/${program.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !program.published }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not update program status.");
      }
      setTrainerPrograms((prev) =>
        prev.map((p) =>
          p.id === program.id ? { ...p, published: !p.published } : p
        )
      );
      toast.success(
        !program.published
          ? `"${program.title}" is now published live.`
          : `"${program.title}" moved to draft.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update program."
      );
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
              Trainer{" "}
              <span className="text-[#4A7A07] dark:text-[#B8F227]">Studio</span>
            </h1>
            {liveActive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Radio className="h-3 w-3 animate-pulse" />
                Neon Realtime
              </span>
            )}
          </div>
          <p className="text-sm text-[#5B6370] dark:text-[#A6AFBE]">
            {trainer.display_name} · {trainer.specialty}
            {trainer.session_rate_cents > 0
              ? ` · ${formatCurrency(trainer.session_rate_cents)}/hr 1-on-1`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link
              href="/dashboard/admin"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#171B22] dark:text-white dark:hover:bg-[#1F252F]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
              Platform Admin
            </Link>
          )}
          <Link
            href="/dashboard/trainer/programs/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#141619] px-5 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
          >
            <Plus className="h-4 w-4 text-[#B8F227] dark:text-[#426C07]" />
            New Program
          </Link>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className={cn(
            "card-elevated rounded-[22px] p-5 transition-all duration-500",
            pulseHighlight &&
              "ring-2 ring-[#B8F227] bg-[#F8FEEB] dark:bg-[#1B2412]"
          )}
        >
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Total Earnings
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <p className="font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
              {formatCurrency(totalRevenueCents)}
            </p>
            <span className="font-mono text-[11px] font-semibold text-[#4A7A07] dark:text-[#B8F227]">
              {paidPayments.length} paid
            </span>
          </div>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Active Clients
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {activeClientCount}
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Confirmed 1-on-1s
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {upcomingBookings.length}
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Programs
          </p>
          <p className="mt-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {trainerPrograms.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Trainer studio views"
        className="inline-flex items-center gap-1 rounded-full bg-white p-1 border border-black/8 dark:bg-[#171B22] dark:border-white/10"
      >
        {(
          [
            { id: "overview" as const, label: "Overview" },
            {
              id: "programs" as const,
              label: `Programs (${trainerPrograms.length})`,
            },
            {
              id: "clients" as const,
              label: `Enrollments (${enrollments.length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
              tab === item.id
                ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                : "text-[#4A515D] hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-7 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {/* Monthly Revenue Chart */}
            <div className="glass-band rounded-[26px] p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Monthly Revenue
                </h2>
                <span className="text-xs text-[#5B6370] dark:text-[#8C95A6]">
                  Last 6 months · Stripe paid
                </span>
              </div>

              <div className="mt-6 grid h-44 grid-cols-6 items-end gap-3 sm:gap-5 pt-4">
                {monthlyRevenue.map((bar, idx) => {
                  const isCurrent = idx === monthlyRevenue.length - 1;
                  const heightPct =
                    bar.revenueCents === 0
                      ? 8
                      : Math.max(
                          18,
                          Math.round((bar.revenueCents / maxMonthCents) * 100)
                        );

                  return (
                    <div
                      key={bar.key}
                      className="flex h-full flex-col items-center justify-end gap-2"
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#5B6370] dark:text-[#A1AAB8]">
                        {formatCurrency(bar.revenueCents)}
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
                            : "text-[#5B6370] dark:text-[#8C95A6]"
                        )}
                      >
                        {bar.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Upcoming 1-on-1 Sessions */}
            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#111315] dark:text-white">
                Upcoming 1-on-1 Sessions
              </h2>

              {upcomingBookings.length === 0 ? (
                <div className="rounded-2xl bg-[#F7F8FA] p-6 text-center dark:bg-[#1A1F27]">
                  <p className="text-sm font-semibold text-[#111315] dark:text-white">
                    No 1-on-1 bookings yet
                  </p>
                  <p className="mt-1 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                    New bookings appear here automatically via Neon Realtime as
                    soon as clients complete Stripe checkout.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingBookings.map((booking) => {
                    const client = clientsById[booking.client_id];
                    const clientName = client?.display_name ?? "Repwise Athlete";
                    const clientAvatar =
                      client?.avatar_url || "/images/coach-kenji.jpg";

                    return (
                      <div
                        key={booking.id}
                        className="flex flex-col gap-3 rounded-2xl bg-[#F7F8FA] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#1A1F27]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Image
                            src={clientAvatar}
                            alt={clientName}
                            width={40}
                            height={40}
                            unoptimized={
                              clientAvatar.startsWith("http") ||
                              clientAvatar.startsWith("/api/")
                            }
                            className="h-10 w-10 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#111315] dark:text-white">
                              {clientName}
                            </p>
                            <p className="flex items-center gap-1.5 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                              <CalendarClock className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                              {formatShortDate(booking.scheduled_at)} ·{" "}
                              {formatTimeRange(
                                booking.scheduled_at,
                                booking.duration_minutes
                              )}
                            </p>
                            {booking.focus_note && (
                              <p className="mt-0.5 truncate text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                                Focus: {booking.focus_note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Link
                            href="/messages"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/8 bg-white text-[#525866] hover:text-[#111315] dark:border-white/12 dark:bg-[#12151B] dark:text-[#A1AAB8] dark:hover:text-white"
                            aria-label={`Message ${clientName}`}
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live Recent Sales Feed */}
          <div className="lg:col-span-5">
            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Recent Sales
                </h2>
                <span className="font-mono text-[11px] font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                  {liveActive ? "Live Postgres feed" : "Synced"}
                </span>
              </div>

              {payments.length === 0 ? (
                <div className="rounded-2xl bg-[#F7F8FA] p-6 text-center dark:bg-[#1A1F27]">
                  <p className="text-sm font-semibold text-[#111315] dark:text-white">
                    No Stripe payments recorded yet
                  </p>
                  <p className="mt-1 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                    Completed program purchases and 1-on-1 bookings stream here
                    in real time.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {payments.slice(0, 12).map((payment, idx) => {
                    const payer = clientsById[payment.payer_id];
                    const payerName = payer?.display_name ?? "Repwise Client";
                    const payerAvatar =
                      payer?.avatar_url || "/images/coach-kenji.jpg";
                    const itemTitle =
                      payment.kind === "booking"
                        ? "60-Min 1-on-1 Coaching Session"
                        : payment.reference_id &&
                            programsById[payment.reference_id]
                          ? programsById[payment.reference_id].title
                          : "Workout Program Enrollment";

                    return (
                      <div
                        key={payment.id}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-all",
                          idx === 0 && pulseHighlight
                            ? "bg-[#F5FDE3] ring-1 ring-[#9AE018] dark:bg-[#B8F227]/12 dark:ring-[#B8F227]/60"
                            : "bg-[#F7F8FA] dark:bg-[#1A1F27]"
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Image
                            src={payerAvatar}
                            alt={payerName}
                            width={36}
                            height={36}
                            unoptimized={
                              payerAvatar.startsWith("http") ||
                              payerAvatar.startsWith("/api/")
                            }
                            className="h-9 w-9 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#111315] dark:text-white">
                              {payerName}
                            </p>
                            <p className="truncate text-xs text-[#5B6370] dark:text-[#A6AFBE]">
                              {itemTitle}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className={cn(
                              "font-mono text-xs font-bold tabular-nums",
                              payment.status === "refunded"
                                ? "text-rose-600 line-through dark:text-rose-400"
                                : "text-[#426C07] dark:text-[#B8F227]"
                            )}
                          >
                            {payment.status === "refunded" ? "-" : "+"}
                            {formatCurrency(payment.amount_cents)}
                          </p>
                          <p className="text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                            {payment.status === "refunded"
                              ? "Refunded"
                              : formatRelativeTime(payment.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "programs" && (
        <div className="grid gap-5 md:grid-cols-2">
          {trainerPrograms.map((program) => {
            const lCount = lessonCounts[program.id] ?? 0;
            const eCount = enrollmentCountByProgram[program.id] ?? 0;

            return (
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
                      unoptimized={
                        program.cover_image_url.startsWith("http") ||
                        program.cover_image_url.startsWith("/api/")
                      }
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                      {program.category} ·{" "}
                      {program.published ? "Published" : "Draft"}
                    </p>
                    <h3 className="text-base font-bold text-[#111315] dark:text-white">
                      {program.title}
                    </h3>
                    <p className="font-mono text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                      {formatCurrency(program.price_cents)} · {lCount} lessons ·{" "}
                      {eCount} enrolled
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-3 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/programs/${program.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6370] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
                    >
                      Preview
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      disabled={togglingId === program.id}
                      onClick={() => togglePublished(program)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6370] hover:text-[#111315] disabled:opacity-50 cursor-pointer dark:text-[#A1AAB8] dark:hover:text-white"
                    >
                      {togglingId === program.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : program.published ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      {program.published ? "Unpublish" : "Publish"}
                    </button>
                  </div>

                  <Link
                    href={`/dashboard/trainer/programs/${program.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                    Edit Lessons
                  </Link>
                </div>
              </div>
            );
          })}

          <Link
            href="/dashboard/trainer/programs/new"
            className="flex min-h-[180px] flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-black/12 bg-white/55 p-6 text-center transition-all hover:border-[#4A7A07] hover:bg-white dark:border-white/15 dark:bg-[#12151B]/60 dark:hover:border-[#B8F227] dark:hover:bg-[#171B22]"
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
          {enrollments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#111315] dark:text-white">
                No enrolled athletes yet
              </p>
              <p className="mt-1 text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                Athletes who purchase your workout programs appear here with
                live lesson progress.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#5B6370] dark:border-white/[0.08] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                  <tr>
                    <th className="px-6 py-3.5">Athlete</th>
                    <th className="px-6 py-3.5">Program</th>
                    <th className="px-6 py-3.5">Paid</th>
                    <th className="px-6 py-3.5">Progress</th>
                    <th className="px-6 py-3.5 text-right">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                  {enrollments.map((enr) => {
                    const client = clientsById[enr.client_id];
                    const clientName =
                      client?.display_name ?? "Repwise Athlete";
                    const clientAvatar =
                      client?.avatar_url || "/images/coach-kenji.jpg";
                    const prog = programsById[enr.program_id];
                    const totalLessons = lessonCounts[enr.program_id] ?? 0;
                    const done =
                      completedCounts[`${enr.client_id}:${enr.program_id}`] ??
                      0;
                    const pct =
                      totalLessons > 0
                        ? Math.min(100, Math.round((done / totalLessons) * 100))
                        : 0;

                    return (
                      <tr
                        key={enr.id}
                        className="transition-colors hover:bg-[#FAFBFC] dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Image
                              src={clientAvatar}
                              alt={clientName}
                              width={34}
                              height={34}
                              unoptimized={
                              clientAvatar.startsWith("http") ||
                              clientAvatar.startsWith("/api/")
                            }
                              className="h-8 w-8 rounded-full object-cover"
                            />
                            <div>
                              <p className="font-semibold text-[#111315] dark:text-white">
                                {clientName}
                              </p>
                              {client?.email && (
                                <p className="text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                                  {client.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-[#525866] dark:text-[#A1AAB8]">
                          {prog?.title ?? "Program"}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs font-semibold tabular-nums text-[#426C07] dark:text-[#B8F227]">
                          {formatCurrency(enr.price_paid_cents)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ECEFF3] dark:bg-white/10">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227]"
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold tabular-nums text-[#5B6370] dark:text-[#A1AAB8]">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href="/messages"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#525866] hover:bg-[#141619] hover:text-[#B8F227] dark:bg-[#1A1F27] dark:text-[#A1AAB8] dark:hover:bg-[#B8F227] dark:hover:text-[#111315]"
                            aria-label={`Message ${clientName}`}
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
          )}
        </div>
      )}
    </div>
  );
}
