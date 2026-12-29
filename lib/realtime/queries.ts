import "server-only";
import { desc, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  bookings,
  enrollments,
  payments,
  profiles,
  programs,
} from "@/lib/db/schema";

export function publishedProgramsQuery() {
  return db
    .select(getTableColumns(programs))
    .from(programs)
    .where(eq(programs.published, true))
    .orderBy(desc(programs.created_at));
}

export function trainerPaymentsQuery(trainerId: string) {
  return db
    .select(getTableColumns(payments))
    .from(payments)
    .where(eq(payments.trainer_id, trainerId))
    .orderBy(desc(payments.created_at));
}

export function trainerBookingsQuery(trainerId: string) {
  return db
    .select(getTableColumns(bookings))
    .from(bookings)
    .where(eq(bookings.trainer_id, trainerId))
    .orderBy(desc(bookings.scheduled_at));
}

export function trainerEnrollmentsQuery(trainerId: string) {
  return db
    .select(getTableColumns(enrollments))
    .from(enrollments)
    .where(eq(enrollments.trainer_id, trainerId))
    .orderBy(desc(enrollments.created_at));
}

// Platform-wide Admin Live Queries
export function allPaymentsQuery() {
  return db
    .select(getTableColumns(payments))
    .from(payments)
    .orderBy(desc(payments.created_at));
}

export function allBookingsQuery() {
  return db
    .select(getTableColumns(bookings))
    .from(bookings)
    .orderBy(desc(bookings.scheduled_at));
}

export function allEnrollmentsQuery() {
  return db
    .select(getTableColumns(enrollments))
    .from(enrollments)
    .orderBy(desc(enrollments.created_at));
}

export function allProgramsQuery() {
  return db
    .select(getTableColumns(programs))
    .from(programs)
    .orderBy(desc(programs.created_at));
}

export function allProfilesQuery() {
  return db
    .select(getTableColumns(profiles))
    .from(profiles)
    .orderBy(desc(profiles.created_at));
}
