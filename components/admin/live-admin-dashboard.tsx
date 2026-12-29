"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import type { SealedLiveQuery } from "@neon/realtime/client";
import { useLiveQuery } from "@neon/realtime-react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useRealtimeReady } from "@/components/layout/realtime-root";
import type {
  BookingRow,
  EnrollmentRow,
  PaymentRow,
  ProfileRow,
  ProgramRow,
} from "@/lib/db/schema";
import { cn, formatCurrency } from "@/lib/utils";

type AdminTab = "overview" | "users" | "programs" | "bookings" | "payments";

interface LiveAdminDashboardProps {
  admin: {
    id: string;
    display_name: string;
    email: string;
  };
  initialPayments: PaymentRow[];
  initialBookings: BookingRow[];
  initialEnrollments: EnrollmentRow[];
  initialPrograms: ProgramRow[];
  initialProfiles: ProfileRow[];
  sealedPayments: SealedLiveQuery<PaymentRow> | null;
  sealedBookings: SealedLiveQuery<BookingRow> | null;
  sealedEnrollments: SealedLiveQuery<EnrollmentRow> | null;
  sealedPrograms: SealedLiveQuery<ProgramRow> | null;
  sealedProfiles: SealedLiveQuery<ProfileRow> | null;
  lessonCounts: Record<string, number>;
  totalLessonsCompleted: number;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatDateTime(value: Date | string): string {
  const d = toDate(value);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatShortDate(value: Date | string): string {
  return toDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function buildMonthlyRevenue(payments: readonly PaymentRow[]) {
  const now = new Date();
  const buckets: Array<{ key: string; month: string; revenueCents: number }> = [];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      month: d.toLocaleDateString("en-US", { month: "short" }),
      revenueCents: 0,
    });
  }

  const map = new Map(buckets.map((b) => [b.key, b]));
  for (const p of payments) {
    if (p.status !== "paid") continue;
    const d = toDate(p.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const b = map.get(key);
    if (b) b.revenueCents += p.amount_cents;
  }

  return buckets;
}

async function renewAdminStream<T>(
  userId: string,
  stream: "payments" | "bookings" | "enrollments" | "programs" | "profiles"
): Promise<SealedLiveQuery<T>> {
  const res = await fetch("/api/realtime/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, stream }),
  });
  if (res.status === 401) {
    window.location.reload();
    throw new Error("Session changed; reloading admin console");
  }
  if (!res.ok) {
    throw new Error(`Could not refresh ${stream} stream (${res.status})`);
  }
  return (await res.json()) as SealedLiveQuery<T>;
}

function LiveAdminRealtimeBridge(
  props: LiveAdminDashboardProps & {
    sealedPayments: SealedLiveQuery<PaymentRow>;
    sealedBookings: SealedLiveQuery<BookingRow>;
    sealedEnrollments: SealedLiveQuery<EnrollmentRow>;
    sealedPrograms: SealedLiveQuery<ProgramRow>;
    sealedProfiles: SealedLiveQuery<ProfileRow>;
  }
) {
  const [paymentsQ] = useState(props.sealedPayments);
  const [bookingsQ] = useState(props.sealedBookings);
  const [enrollmentsQ] = useState(props.sealedEnrollments);
  const [programsQ] = useState(props.sealedPrograms);
  const [profilesQ] = useState(props.sealedProfiles);

  const refreshPayments = useCallback(
    () => renewAdminStream<PaymentRow>(props.admin.id, "payments"),
    [props.admin.id]
  );
  const refreshBookings = useCallback(
    () => renewAdminStream<BookingRow>(props.admin.id, "bookings"),
    [props.admin.id]
  );
  const refreshEnrollments = useCallback(
    () => renewAdminStream<EnrollmentRow>(props.admin.id, "enrollments"),
    [props.admin.id]
  );
  const refreshPrograms = useCallback(
    () => renewAdminStream<ProgramRow>(props.admin.id, "programs"),
    [props.admin.id]
  );
  const refreshProfiles = useCallback(
    () => renewAdminStream<ProfileRow>(props.admin.id, "profiles"),
    [props.admin.id]
  );

  const paymentsLive = useLiveQuery(paymentsQ, {
    initialData: props.initialPayments,
    refreshQuery: refreshPayments,
  });
  const bookingsLive = useLiveQuery(bookingsQ, {
    initialData: props.initialBookings,
    refreshQuery: refreshBookings,
  });
  const enrollmentsLive = useLiveQuery(enrollmentsQ, {
    initialData: props.initialEnrollments,
    refreshQuery: refreshEnrollments,
  });
  const programsLive = useLiveQuery(programsQ, {
    initialData: props.initialPrograms,
    refreshQuery: refreshPrograms,
  });
  const profilesLive = useLiveQuery(profilesQ, {
    initialData: props.initialProfiles,
    refreshQuery: refreshProfiles,
  });

  const liveActive =
    paymentsLive.status === "live" ||
    bookingsLive.status === "live" ||
    enrollmentsLive.status === "live" ||
    programsLive.status === "live" ||
    profilesLive.status === "live";

  return (
    <AdminDashboardView
      admin={props.admin}
      payments={paymentsLive.data ?? props.initialPayments}
      bookings={bookingsLive.data ?? props.initialBookings}
      enrollments={enrollmentsLive.data ?? props.initialEnrollments}
      programs={programsLive.data ?? props.initialPrograms}
      profiles={profilesLive.data ?? props.initialProfiles}
      lessonCounts={props.lessonCounts}
      totalLessonsCompleted={props.totalLessonsCompleted}
      liveActive={liveActive}
    />
  );
}

export function LiveAdminDashboard(props: LiveAdminDashboardProps) {
  const realtimeReady = useRealtimeReady();

  if (
    realtimeReady &&
    props.sealedPayments &&
    props.sealedBookings &&
    props.sealedEnrollments &&
    props.sealedPrograms &&
    props.sealedProfiles
  ) {
    return (
      <LiveAdminRealtimeBridge
        key={props.sealedPayments.queryFingerprint}
        {...props}
        sealedPayments={props.sealedPayments}
        sealedBookings={props.sealedBookings}
        sealedEnrollments={props.sealedEnrollments}
        sealedPrograms={props.sealedPrograms}
        sealedProfiles={props.sealedProfiles}
      />
    );
  }

  return (
    <AdminDashboardView
      admin={props.admin}
      payments={props.initialPayments}
      bookings={props.initialBookings}
      enrollments={props.initialEnrollments}
      programs={props.initialPrograms}
      profiles={props.initialProfiles}
      lessonCounts={props.lessonCounts}
      totalLessonsCompleted={props.totalLessonsCompleted}
      liveActive={false}
    />
  );
}

function AdminDashboardView({
  admin,
  payments,
  bookings,
  enrollments,
  programs,
  profiles,
  lessonCounts,
  totalLessonsCompleted,
  liveActive,
}: {
  admin: LiveAdminDashboardProps["admin"];
  payments: readonly PaymentRow[];
  bookings: readonly BookingRow[];
  enrollments: readonly EnrollmentRow[];
  programs: readonly ProgramRow[];
  profiles: readonly ProfileRow[];
  lessonCounts: Record<string, number>;
  totalLessonsCompleted: number;
  liveActive: boolean;
}) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "client" | "trainer" | "admin">("all");
  const [programSearch, setProgramSearch] = useState("");
  const [programStatusFilter, setProgramStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"all" | "confirmed" | "completed" | "cancelled">("all");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "program" | "booking" | "refunded">("all");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Optimistic local override maps when Realtime is inactive or between frames
  const [roleOverrides, setRoleOverrides] = useState<Record<string, string>>({});
  const [publishOverrides, setPublishOverrides] = useState<Record<string, boolean>>({});
  const [deletedProgramIds, setDeletedProgramIds] = useState<Record<string, boolean>>({});
  const [bookingOverrides, setBookingOverrides] = useState<Record<string, string>>({});

  const effectiveProfiles = useMemo(
    () =>
      profiles.map((p) =>
        roleOverrides[p.id] ? { ...p, role: roleOverrides[p.id] } : p
      ),
    [profiles, roleOverrides]
  );

  const effectivePrograms = useMemo(
    () =>
      programs
        .filter((p) => !deletedProgramIds[p.id])
        .map((p) =>
          publishOverrides[p.id] !== undefined
            ? { ...p, published: publishOverrides[p.id] }
            : p
        ),
    [programs, deletedProgramIds, publishOverrides]
  );

  const effectiveBookings = useMemo(
    () =>
      bookings.map((b) =>
        bookingOverrides[b.id] ? { ...b, status: bookingOverrides[b.id] } : b
      ),
    [bookings, bookingOverrides]
  );

  const profilesById = useMemo(
    () => Object.fromEntries(effectiveProfiles.map((p) => [p.id, p])),
    [effectiveProfiles]
  );
  const programsById = useMemo(
    () => Object.fromEntries(effectivePrograms.map((p) => [p.id, p])),
    [effectivePrograms]
  );

  // Platform KPIs
  const paidPayments = useMemo(
    () => payments.filter((p) => p.status === "paid"),
    [payments]
  );
  const refundedPayments = useMemo(
    () => payments.filter((p) => p.status === "refunded"),
    [payments]
  );
  const totalGmvCents = useMemo(
    () => paidPayments.reduce((sum, p) => sum + p.amount_cents, 0),
    [paidPayments]
  );
  const totalRefundedCents = useMemo(
    () => refundedPayments.reduce((sum, p) => sum + p.amount_cents, 0),
    [refundedPayments]
  );

  const userCounts = useMemo(() => {
    let clients = 0;
    let trainers = 0;
    let admins = 0;
    for (const p of effectiveProfiles) {
      if (p.role === "admin") admins += 1;
      else if (p.role === "trainer") trainers += 1;
      else clients += 1;
    }
    return { total: effectiveProfiles.length, clients, trainers, admins };
  }, [effectiveProfiles]);

  const programCounts = useMemo(() => {
    const published = effectivePrograms.filter((p) => p.published).length;
    return {
      total: effectivePrograms.length,
      published,
      draft: effectivePrograms.length - published,
    };
  }, [effectivePrograms]);

  const bookingCounts = useMemo(() => {
    let confirmed = 0;
    let completed = 0;
    let cancelled = 0;
    for (const b of effectiveBookings) {
      if (b.status === "completed") completed += 1;
      else if (b.status === "cancelled") cancelled += 1;
      else confirmed += 1;
    }
    return { total: effectiveBookings.length, confirmed, completed, cancelled };
  }, [effectiveBookings]);

  const monthlyRevenue = useMemo(
    () => buildMonthlyRevenue(payments),
    [payments]
  );
  const maxMonthCents = Math.max(
    100,
    ...monthlyRevenue.map((b) => b.revenueCents)
  );

  const enrollmentCountByProgram = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of enrollments) {
      map[e.program_id] = (map[e.program_id] ?? 0) + 1;
    }
    return map;
  }, [enrollments]);

  // Unified chronological platform activity feed
  const activityFeed = useMemo(() => {
    type FeedItem = {
      id: string;
      kind: "payment" | "booking" | "enrollment" | "program" | "user";
      title: string;
      subtitle: string;
      badge: string;
      timestamp: Date;
      tone: "volt" | "rose" | "neutral";
    };

    const items: FeedItem[] = [];

    for (const p of payments.slice(0, 15)) {
      const payer = profilesById[p.payer_id]?.display_name ?? "Client";
      const trainer = profilesById[p.trainer_id]?.display_name ?? "Coach";
      items.push({
        id: `pay-${p.id}`,
        kind: "payment",
        title: `${payer} ${p.status === "refunded" ? "refunded" : "paid"} ${formatCurrency(p.amount_cents)}`,
        subtitle: `${p.kind === "booking" ? "1-on-1 Session" : "Program"} · Coach ${trainer}`,
        badge: p.status === "refunded" ? "Refund" : "Stripe Paid",
        timestamp: toDate(p.created_at),
        tone: p.status === "refunded" ? "rose" : "volt",
      });
    }

    for (const b of effectiveBookings.slice(0, 10)) {
      const client = profilesById[b.client_id]?.display_name ?? "Client";
      const trainer = profilesById[b.trainer_id]?.display_name ?? "Coach";
      items.push({
        id: `bk-${b.id}`,
        kind: "booking",
        title: `1-on-1 Session: ${client} × ${trainer}`,
        subtitle: `Scheduled ${formatDateTime(b.scheduled_at)}`,
        badge: b.status,
        timestamp: toDate(b.created_at),
        tone: b.status === "cancelled" ? "rose" : "neutral",
      });
    }

    for (const prog of effectivePrograms.slice(0, 8)) {
      const trainer = profilesById[prog.trainer_id]?.display_name ?? "Coach";
      items.push({
        id: `prog-${prog.id}`,
        kind: "program",
        title: `Program: ${prog.title}`,
        subtitle: `${trainer} · ${prog.category} · ${formatCurrency(prog.price_cents)}`,
        badge: prog.published ? "Published" : "Draft",
        timestamp: toDate(prog.created_at),
        tone: "neutral",
      });
    }

    for (const u of effectiveProfiles.slice(0, 8)) {
      items.push({
        id: `user-${u.id}`,
        kind: "user",
        title: `${u.display_name} joined as ${u.role}`,
        subtitle: u.email,
        badge: u.role,
        timestamp: toDate(u.created_at),
        tone: "neutral",
      });
    }

    return items
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 20);
  }, [payments, effectiveBookings, effectivePrograms, effectiveProfiles, profilesById]);

  // Top coaches leaderboard
  const topCoaches = useMemo(() => {
    const trainers = effectiveProfiles.filter(
      (p) => p.role === "trainer" || p.role === "admin"
    );
    return trainers
      .map((t) => {
        const rev = paidPayments
          .filter((p) => p.trainer_id === t.id)
          .reduce((sum, p) => sum + p.amount_cents, 0);
        const progs = effectivePrograms.filter((p) => p.trainer_id === t.id).length;
        const enrs = enrollments.filter((e) => e.trainer_id === t.id).length;
        const bks = effectiveBookings.filter(
          (b) => b.trainer_id === t.id && b.status !== "cancelled"
        ).length;
        return { trainer: t, revenueCents: rev, programs: progs, enrollments: enrs, bookings: bks };
      })
      .sort((a, b) => b.revenueCents - a.revenueCents || b.programs - a.programs)
      .slice(0, 6);
  }, [effectiveProfiles, paidPayments, effectivePrograms, enrollments, effectiveBookings]);

  // Filtered lists
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return effectiveProfiles.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.display_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.specialty.toLowerCase().includes(q)
      );
    });
  }, [effectiveProfiles, userSearch, roleFilter]);

  const filteredPrograms = useMemo(() => {
    const q = programSearch.trim().toLowerCase();
    return effectivePrograms.filter((p) => {
      if (programStatusFilter === "published" && !p.published) return false;
      if (programStatusFilter === "draft" && p.published) return false;
      if (!q) return true;
      const trainer = profilesById[p.trainer_id]?.display_name ?? "";
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        trainer.toLowerCase().includes(q)
      );
    });
  }, [effectivePrograms, programSearch, programStatusFilter, profilesById]);

  const filteredBookings = useMemo(() => {
    return effectiveBookings.filter((b) =>
      bookingStatusFilter === "all" ? true : b.status === bookingStatusFilter
    );
  }, [effectiveBookings, bookingStatusFilter]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (paymentFilter === "all") return true;
      if (paymentFilter === "refunded") return p.status === "refunded";
      return p.kind === paymentFilter;
    });
  }, [payments, paymentFilter]);

  // Admin mutation actions
  async function updateUserRole(userId: string, role: "client" | "trainer" | "admin") {
    setBusyKey(`role:${userId}`);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not update user role.");
      }
      setRoleOverrides((prev) => ({ ...prev, [userId]: role }));
      toast.success(`Updated ${payload.user.display_name} to ${role}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Role update failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleProgramPublished(program: ProgramRow) {
    setBusyKey(`pub:${program.id}`);
    try {
      const res = await fetch(`/api/programs/${program.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !program.published }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not update program.");
      }
      setPublishOverrides((prev) => ({
        ...prev,
        [program.id]: !program.published,
      }));
      toast.success(
        !program.published
          ? `Published "${program.title}".`
          : `Unpublished "${program.title}".`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function deleteProgram(program: ProgramRow) {
    const ok = window.confirm(
      `Permanently delete "${program.title}" and all its lessons?`
    );
    if (!ok) return;

    setBusyKey(`del:${program.id}`);
    try {
      const res = await fetch(`/api/programs/${program.id}`, {
        method: "DELETE",
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not delete program.");
      }
      setDeletedProgramIds((prev) => ({ ...prev, [program.id]: true }));
      toast.success(`Deleted "${program.title}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyKey(null);
    }
  }

  async function updateBookingStatus(
    bookingId: string,
    status: "confirmed" | "completed" | "cancelled"
  ) {
    setBusyKey(`bk:${bookingId}`);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not update booking.");
      }
      setBookingOverrides((prev) => ({ ...prev, [bookingId]: status }));
      toast.success(`Booking marked ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking update failed.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#141619] text-[#B8F227] dark:bg-[#B8F227] dark:text-[#111315]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white sm:text-4xl">
              Platform{" "}
              <span className="text-[#4A7A07] dark:text-[#B8F227]">Admin</span>
            </h1>
            {liveActive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Radio className="h-3 w-3 animate-pulse" />
                Neon Realtime · All Tables
              </span>
            )}
          </div>
          <p className="text-sm text-[#5B6370] dark:text-[#A6AFBE]">
            Signed in as {admin.display_name} ({admin.email}) · Complete
            visibility across users, programs, 1-on-1 calls, and Stripe revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/trainer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#171B22] dark:text-white dark:hover:bg-[#1F252F]"
          >
            Trainer Studio
          </Link>
          <Link
            href="/dashboard/client"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#171B22] dark:text-white dark:hover:bg-[#1F252F]"
          >
            Client View
          </Link>
          <Link
            href="/dashboard/trainer/programs/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#141619] px-5 text-xs font-semibold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
          >
            <Plus className="h-4 w-4 text-[#B8F227] dark:text-[#426C07]" />
            New Program
          </Link>
        </div>
      </div>

      {/* Platform KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Platform GMV
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {formatCurrency(totalGmvCents)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#4A7A07] dark:text-[#B8F227]">
            {paidPayments.length} paid
            {totalRefundedCents > 0
              ? ` · ${formatCurrency(totalRefundedCents)} refunded`
              : ""}
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Total Users
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {userCounts.total}
          </p>
          <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
            {userCounts.clients} clients · {userCounts.trainers} trainers ·{" "}
            {userCounts.admins} admins
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Programs
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {programCounts.total}
          </p>
          <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
            {programCounts.published} published · {programCounts.draft} draft
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            Enrollments
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {enrollments.length}
          </p>
          <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
            {totalLessonsCompleted} lessons completed
          </p>
        </div>

        <div className="card-elevated rounded-[22px] p-5">
          <p className="text-xs font-medium text-[#5B6370] dark:text-[#A1AAB8]">
            1-on-1 Bookings
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#111315] dark:text-white">
            {bookingCounts.total}
          </p>
          <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
            {bookingCounts.confirmed} active · {bookingCounts.completed} done
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap items-center gap-1 rounded-2xl sm:rounded-full bg-white p-1 border border-black/8 w-fit dark:bg-[#171B22] dark:border-white/10"
      >
        {(
          [
            { id: "overview" as const, label: "Overview", icon: Activity },
            {
              id: "users" as const,
              label: `Users (${effectiveProfiles.length})`,
              icon: Users,
            },
            {
              id: "programs" as const,
              label: `Programs (${effectivePrograms.length})`,
              icon: BookOpen,
            },
            {
              id: "bookings" as const,
              label: `Bookings (${effectiveBookings.length})`,
              icon: CalendarClock,
            },
            {
              id: "payments" as const,
              label: `Payments (${payments.length})`,
              icon: CreditCard,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                tab === item.id
                  ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                  : "text-[#4A515D] hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="grid gap-7 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {/* Revenue Chart */}
            <div className="glass-band rounded-[26px] p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Platform Revenue (Last 6 Months)
                </h2>
                <span className="font-mono text-xs font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                  Total {formatCurrency(totalGmvCents)}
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

            {/* Coach Leaderboard */}
            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Coach Performance
                </h2>
                <span className="text-xs text-[#5B6370] dark:text-[#8C95A6]">
                  Programs · Enrollments · 1-on-1s
                </span>
              </div>

              <div className="space-y-3">
                {topCoaches.map((row) => (
                  <div
                    key={row.trainer.id}
                    className="flex flex-col gap-3 rounded-2xl bg-[#F7F8FA] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#1A1F27]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Image
                        src={row.trainer.avatar_url}
                        alt={row.trainer.display_name}
                        width={40}
                        height={40}
                        unoptimized={
                          row.trainer.avatar_url.startsWith("http") ||
                          row.trainer.avatar_url.startsWith("/api/")
                        }
                        className="h-10 w-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#111315] dark:text-white">
                          {row.trainer.display_name}
                        </p>
                        <p className="truncate text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                          {row.programs} programs · {row.enrollments} enrollments ·{" "}
                          {row.bookings} bookings
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-extrabold tabular-nums text-[#426C07] dark:text-[#B8F227]">
                        {formatCurrency(row.revenueCents)}
                      </span>
                      <Link
                        href={`/trainers/${row.trainer.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/8 bg-white text-[#525866] hover:text-[#111315] dark:border-white/10 dark:bg-[#12151B] dark:text-[#A1AAB8] dark:hover:text-white"
                        aria-label={`View ${row.trainer.display_name}`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unified Live Platform Activity Feed */}
          <div className="lg:col-span-5">
            <div className="card-elevated rounded-[26px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111315] dark:text-white">
                  Live Platform Activity
                </h2>
                <span className="font-mono text-[11px] font-semibold text-[#4A7A07] dark:text-[#B8F227]">
                  {liveActive ? "Streaming" : "Synced"}
                </span>
              </div>

              {activityFeed.length === 0 ? (
                <p className="rounded-2xl bg-[#F7F8FA] p-6 text-center text-xs text-[#5B6370] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                  No activity recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                  {activityFeed.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-2xl bg-[#F7F8FA] p-3.5 dark:bg-[#1A1F27]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111315] dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#5B6370] dark:text-[#A6AFBE]">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                            item.tone === "volt"
                              ? "bg-[#B8F227]/20 text-[#426C07] dark:text-[#B8F227]"
                              : item.tone === "rose"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                : "bg-black/6 text-[#525866] dark:bg-white/10 dark:text-[#A1AAB8]"
                          )}
                        >
                          {item.badge}
                        </span>
                        <p className="mt-1 text-[10px] text-[#5B6370] dark:text-[#8C95A6]">
                          {formatDateTime(item.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, specialty..."
                className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-xs text-[#111315] focus:border-[#111315] focus:outline-none dark:border-white/12 dark:bg-[#171B22] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "client", "trainer", "admin"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer",
                    roleFilter === r
                      ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                      : "bg-white border border-black/10 text-[#525866] dark:bg-[#171B22] dark:border-white/10 dark:text-[#A1AAB8]"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="card-elevated overflow-hidden rounded-[26px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#5B6370] dark:border-white/[0.08] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Specialty / Rate</th>
                    <th className="px-6 py-3.5">Activity</th>
                    <th className="px-6 py-3.5">Joined</th>
                    <th className="px-6 py-3.5 text-right">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                  {filteredUsers.map((u) => {
                    const userPrograms = effectivePrograms.filter(
                      (p) => p.trainer_id === u.id
                    ).length;
                    const userEnrollments = enrollments.filter(
                      (e) => e.client_id === u.id
                    ).length;
                    const userBookings = effectiveBookings.filter(
                      (b) => b.client_id === u.id || b.trainer_id === u.id
                    ).length;

                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-[#FAFBFC] dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Image
                              src={u.avatar_url}
                              alt={u.display_name}
                              width={36}
                              height={36}
                              unoptimized={
                                u.avatar_url.startsWith("http") ||
                                u.avatar_url.startsWith("/api/")
                              }
                              className="h-9 w-9 rounded-full object-cover shrink-0"
                            />
                            <div>
                              <p className="font-bold text-[#111315] dark:text-white">
                                {u.display_name}
                              </p>
                              <p className="text-xs text-[#5B6370] dark:text-[#8C95A6]">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-[#525866] dark:text-[#A1AAB8]">
                          <p>{u.specialty || "—"}</p>
                          {u.session_rate_cents > 0 && (
                            <p className="font-mono text-[11px] text-[#4A7A07] dark:text-[#B8F227]">
                              {formatCurrency(u.session_rate_cents)}/hr
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-[#525866] dark:text-[#A1AAB8]">
                          {userPrograms} prog · {userEnrollments} enr ·{" "}
                          {userBookings} bk
                        </td>
                        <td className="px-6 py-4 text-xs text-[#5B6370] dark:text-[#8C95A6]">
                          {formatShortDate(u.created_at)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <select
                            aria-label={`Role for ${u.display_name}`}
                            disabled={busyKey === `role:${u.id}`}
                            value={u.role}
                            onChange={(e) =>
                              updateUserRole(
                                u.id,
                                e.target.value as "client" | "trainer" | "admin"
                              )
                            }
                            className="rounded-full border border-black/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#111315] focus:outline-none dark:border-white/15 dark:bg-[#1A1F27] dark:text-white cursor-pointer"
                          >
                            <option value="client">Client</option>
                            <option value="trainer">Trainer</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PROGRAMS TAB */}
      {tab === "programs" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <input
                type="text"
                value={programSearch}
                onChange={(e) => setProgramSearch(e.target.value)}
                placeholder="Search title, category, coach..."
                className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-4 text-xs text-[#111315] focus:border-[#111315] focus:outline-none dark:border-white/12 dark:bg-[#171B22] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "published", "draft"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setProgramStatusFilter(st)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer",
                    programStatusFilter === st
                      ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                      : "bg-white border border-black/10 text-[#525866] dark:bg-[#171B22] dark:border-white/10 dark:text-[#A1AAB8]"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredPrograms.map((program) => {
              const trainerName =
                profilesById[program.trainer_id]?.display_name ?? "Coach";
              const lCount = lessonCounts[program.id] ?? 0;
              const eCount = enrollmentCountByProgram[program.id] ?? 0;

              return (
                <div
                  key={program.id}
                  className="card-elevated rounded-[24px] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-36 dark:bg-[#1A1F27]">
                      <Image
                        src={program.cover_image_url}
                        alt={program.title}
                        fill
                        sizes="144px"
                        unoptimized={
                          program.cover_image_url.startsWith("http") ||
                          program.cover_image_url.startsWith("/api/")
                        }
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                            program.published
                              ? "bg-[#B8F227]/20 text-[#426C07] dark:text-[#B8F227]"
                              : "bg-black/8 text-[#525866] dark:bg-white/10 dark:text-[#A1AAB8]"
                          )}
                        >
                          {program.published ? "Published" : "Draft"}
                        </span>
                        <span className="text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                          {program.category} · {trainerName}
                        </span>
                      </div>
                      <h3 className="truncate text-base font-bold text-[#111315] dark:text-white">
                        {program.title}
                      </h3>
                      <p className="font-mono text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                        {formatCurrency(program.price_cents)} · {lCount} lessons ·{" "}
                        {eCount} enrolled
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/programs/${program.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6370] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
                      >
                        Preview
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/dashboard/trainer/programs/${program.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6370] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyKey === `pub:${program.id}`}
                        onClick={() => toggleProgramPublished(program)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-[#111315] hover:bg-[#F3F5F7] disabled:opacity-50 cursor-pointer dark:border-white/12 dark:bg-[#1A1F27] dark:text-white"
                      >
                        {busyKey === `pub:${program.id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : program.published ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        {program.published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `del:${program.id}`}
                        onClick={() => deleteProgram(program)}
                        aria-label={`Delete ${program.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-500/20 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BOOKINGS TAB */}
      {tab === "bookings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "confirmed", "completed", "cancelled"] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingStatusFilter(st)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer",
                    bookingStatusFilter === st
                      ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                      : "bg-white border border-black/10 text-[#525866] dark:bg-[#171B22] dark:border-white/10 dark:text-[#A1AAB8]"
                  )}
                >
                  {st}
                </button>
              )
            )}
          </div>

          <div className="card-elevated overflow-hidden rounded-[26px]">
            {filteredBookings.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                No bookings match this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-black/[0.06] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#5B6370] dark:border-white/[0.08] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                    <tr>
                      <th className="px-6 py-3.5">Client & Coach</th>
                      <th className="px-6 py-3.5">Scheduled</th>
                      <th className="px-6 py-3.5">Amount</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                    {filteredBookings.map((b) => {
                      const client =
                        profilesById[b.client_id]?.display_name ?? "Client";
                      const trainer =
                        profilesById[b.trainer_id]?.display_name ?? "Coach";

                      return (
                        <tr
                          key={b.id}
                          className="hover:bg-[#FAFBFC] dark:hover:bg-white/[0.02]"
                        >
                          <td className="px-6 py-4">
                            <p className="font-bold text-[#111315] dark:text-white">
                              {client} → {trainer}
                            </p>
                            {b.focus_note && (
                              <p className="text-xs text-[#5B6370] dark:text-[#8C95A6] truncate max-w-xs">
                                {b.focus_note}
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-xs text-[#525866] dark:text-[#A1AAB8]">
                            {formatDateTime(b.scheduled_at)} ({b.duration_minutes}m)
                          </td>
                          <td className="px-6 py-4 font-mono text-xs font-bold tabular-nums text-[#426C07] dark:text-[#B8F227]">
                            {formatCurrency(b.price_paid_cents)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                                b.status === "confirmed"
                                  ? "bg-[#B8F227]/20 text-[#426C07] dark:text-[#B8F227]"
                                  : b.status === "completed"
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/calls/${b.id}`}
                                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#141619] px-3 text-[11px] font-semibold text-white hover:bg-[#23272D] dark:bg-[#B8F227] dark:text-[#111315]"
                              >
                                <Video className="h-3 w-3" />
                                Call
                              </Link>
                              {b.status !== "completed" && (
                                <button
                                  type="button"
                                  disabled={busyKey === `bk:${b.id}`}
                                  onClick={() =>
                                    updateBookingStatus(b.id, "completed")
                                  }
                                  title="Mark completed"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer dark:text-emerald-300"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {b.status !== "cancelled" && (
                                <button
                                  type="button"
                                  disabled={busyKey === `bk:${b.id}`}
                                  onClick={() =>
                                    updateBookingStatus(b.id, "cancelled")
                                  }
                                  title="Cancel booking"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer dark:text-rose-400"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAYMENTS LEDGER TAB */}
      {tab === "payments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "program", "booking", "refunded"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setPaymentFilter(f)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer",
                  paymentFilter === f
                    ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                    : "bg-white border border-black/10 text-[#525866] dark:bg-[#171B22] dark:border-white/10 dark:text-[#A1AAB8]"
                )}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="card-elevated overflow-hidden rounded-[26px]">
            {filteredPayments.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#5B6370] dark:text-[#A1AAB8]">
                No Stripe transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-black/[0.06] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#5B6370] dark:border-white/[0.08] dark:bg-[#1A1F27] dark:text-[#A1AAB8]">
                    <tr>
                      <th className="px-6 py-3.5">Payer → Coach</th>
                      <th className="px-6 py-3.5">Item</th>
                      <th className="px-6 py-3.5">Amount</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Stripe Session</th>
                      <th className="px-6 py-3.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.08]">
                    {filteredPayments.map((p) => {
                      const payer =
                        profilesById[p.payer_id]?.display_name ?? p.payer_id;
                      const trainer =
                        profilesById[p.trainer_id]?.display_name ??
                        p.trainer_id;
                      const itemTitle =
                        p.kind === "booking"
                          ? "1-on-1 Coaching Session"
                          : p.reference_id && programsById[p.reference_id]
                            ? programsById[p.reference_id].title
                            : "Workout Program";

                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-[#FAFBFC] dark:hover:bg-white/[0.02]"
                        >
                          <td className="px-6 py-4">
                            <p className="font-bold text-[#111315] dark:text-white">
                              {payer} → {trainer}
                            </p>
                          </td>
                          <td className="px-6 py-4 text-xs text-[#525866] dark:text-[#A1AAB8]">
                            <span className="capitalize font-semibold">
                              {p.kind}
                            </span>{" "}
                            · {itemTitle}
                          </td>
                          <td className="px-6 py-4 font-mono text-xs font-bold tabular-nums text-[#426C07] dark:text-[#B8F227]">
                            {formatCurrency(p.amount_cents)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                                p.status === "refunded"
                                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                  : "bg-[#B8F227]/20 text-[#426C07] dark:text-[#B8F227]"
                              )}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                            {p.stripe_session_id.slice(0, 22)}…
                          </td>
                          <td className="px-6 py-4 text-right text-xs text-[#5B6370] dark:text-[#8C95A6]">
                            {formatDateTime(p.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
