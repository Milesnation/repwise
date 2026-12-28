"use client";

import { useSyncExternalStore } from "react";
import {
  BOOKINGS,
  CLIENT_ENROLLMENTS,
  DEMO_CLIENT,
  PROGRAMS,
  type Booking,
  type Program,
} from "./mock-data";

export interface PrototypeState {
  programs: Program[];
  bookings: Booking[];
  enrolledProgramIds: string[];
}

const STORAGE_KEY = "repwise-prototype-store-v1";

const DEFAULT_STATE: PrototypeState = {
  programs: PROGRAMS,
  bookings: BOOKINGS,
  enrolledProgramIds: CLIENT_ENROLLMENTS.map((e) => e.program_id),
};

const listeners = new Set<() => void>();
let cachedState: PrototypeState | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function readFromStorage(): PrototypeState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  if (cachedState) return cachedState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedState = DEFAULT_STATE;
      return cachedState;
    }
    const parsed = JSON.parse(raw) as Partial<PrototypeState>;
    const mergedPrograms = Array.isArray(parsed.programs)
      ? parsed.programs
      : DEFAULT_STATE.programs;
    const mergedBookings = Array.isArray(parsed.bookings)
      ? parsed.bookings
      : DEFAULT_STATE.bookings;
    const mergedEnrolled = Array.isArray(parsed.enrolledProgramIds)
      ? parsed.enrolledProgramIds
      : DEFAULT_STATE.enrolledProgramIds;
    cachedState = {
      programs: mergedPrograms,
      bookings: mergedBookings,
      enrolledProgramIds: mergedEnrolled,
    };
    return cachedState;
  } catch {
    cachedState = DEFAULT_STATE;
    return cachedState;
  }
}

function writeToStorage(next: PrototypeState): { ok: true } | { ok: false; error: string } {
  if (typeof window === "undefined") {
    return { ok: false, error: "Storage unavailable on server" };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    cachedState = next;
    emit();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save state",
    };
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  function onStorage(e: StorageEvent) {
    if (e.key === STORAGE_KEY) {
      cachedState = null;
      emit();
    }
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getServerSnapshot(): PrototypeState {
  return DEFAULT_STATE;
}

export function usePrototypeStore(): PrototypeState {
  return useSyncExternalStore(subscribe, readFromStorage, getServerSnapshot);
}

export function savePrototypeProgram(program: Program): { ok: true } | { ok: false; error: string } {
  const current = readFromStorage();
  const exists = current.programs.some((p) => p.id === program.id);
  const programs = exists
    ? current.programs.map((p) => (p.id === program.id ? program : p))
    : [program, ...current.programs];
  return writeToStorage({ ...current, programs });
}

export function enrollPrototypeProgram(programId: string): { ok: true } | { ok: false; error: string } {
  const current = readFromStorage();
  if (current.enrolledProgramIds.includes(programId)) {
    return { ok: true };
  }
  return writeToStorage({
    ...current,
    enrolledProgramIds: [...current.enrolledProgramIds, programId],
  });
}

export function savePrototypeBooking(booking: Booking): { ok: true } | { ok: false; error: string } {
  const current = readFromStorage();
  const exists = current.bookings.some((b) => b.id === booking.id);
  const bookings = exists
    ? current.bookings.map((b) => (b.id === booking.id ? booking : b))
    : [booking, ...current.bookings];
  return writeToStorage({ ...current, bookings });
}

export function createPrototypeBooking(params: {
  trainerId: string;
  isoDate: string;
  slot: string;
  dateLabel: string;
  timeLabel: string;
  pricePaidCents: number;
  focusNote?: string;
}): Booking {
  const slugPart = `${params.trainerId.replace(/^trainer-/, "")}-${params.isoDate}-${params.slot.replace(":", "")}`;
  const id = `bk-${slugPart}`;
  const booking: Booking = {
    id,
    client_id: DEMO_CLIENT.id,
    client_name: DEMO_CLIENT.display_name,
    client_avatar: DEMO_CLIENT.avatar_url,
    trainer_id: params.trainerId,
    scheduled_at: `${params.isoDate}T${params.slot}:00Z`,
    date_label: params.dateLabel,
    time_label: params.timeLabel,
    duration_minutes: 60,
    price_paid_cents: params.pricePaidCents,
    status: "confirmed",
    stream_call_id: `repwise-booking-${id}`,
    focus_note: params.focusNote?.trim() || "1-on-1 personal coaching session",
  };
  savePrototypeBooking(booking);
  return booking;
}
