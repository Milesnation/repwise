import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatTotalMinutes(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export const STANDARD_TIME_SLOTS = [
  "09:00",
  "11:00",
  "14:00",
  "16:00",
  "18:00",
] as const;

export function formatSlotLabel(slot: string): string {
  const [hStr, mStr] = slot.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${suffix}`;
}

export interface UpcomingDay {
  isoDate: string;
  weekday: string;
  dayNum: string;
  month: string;
  label: string;
}

export function getUpcomingDays(count = 7): UpcomingDay[] {
  // Deterministic base dates for SSR + hydration parity
  const base = new Date("2026-12-29T12:00:00Z");
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return Array.from({ length: count }, (_, idx) => {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + idx);
    const isoDate = d.toISOString().slice(0, 10);
    const weekday = weekdays[d.getUTCDay()];
    const dayNum = String(d.getUTCDate());
    const month = months[d.getUTCMonth()];
    return {
      isoDate,
      weekday,
      dayNum,
      month,
      label: idx === 0 ? "Tomorrow" : `${weekday}, ${month} ${dayNum}`,
    };
  });
}
