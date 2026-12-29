import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: text("id").primaryKey(),
  role: text("role").notNull().default("client"),
  display_name: text("display_name").notNull(),
  email: text("email").notNull(),
  avatar_url: text("avatar_url").notNull().default("/images/coach-kenji.jpg"),
  headline: text("headline").notNull().default(""),
  specialty: text("specialty").notNull().default(""),
  bio: text("bio").notNull().default(""),
  session_rate_cents: integer("session_rate_cents").notNull().default(0),
  location: text("location").notNull().default(""),
  credentials: jsonb("credentials").$type<string[]>().notNull().default([]),
  response_time: text("response_time").notNull().default("Replies within 1 hour"),
  created_at: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const programs = pgTable(
  "programs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    trainer_id: text("trainer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    short_tagline: text("short_tagline").notNull().default(""),
    description: text("description").notNull(),
    category: text("category").notNull(),
    level: text("level").notNull().default("All Levels"),
    cover_image_url: text("cover_image_url").notNull(),
    price_cents: integer("price_cents").notNull(),
    published: boolean("published").notNull().default(false),
    outcomes: jsonb("outcomes").$type<string[]>().notNull().default([]),
    equipment: jsonb("equipment").$type<string[]>().notNull().default([]),
    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("programs_slug_idx").on(table.slug),
    index("programs_trainer_idx").on(table.trainer_id),
  ]
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    program_id: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    video_url: text("video_url").notNull(),
    poster_url: text("poster_url").notNull().default(""),
    imagekit_file_id: text("imagekit_file_id"),
    duration_seconds: integer("duration_seconds").notNull().default(0),
    position: integer("position").notNull().default(1),
    is_preview: boolean("is_preview").notNull().default(false),
    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("lessons_program_position_idx").on(table.program_id, table.position),
  ]
);

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    client_id: text("client_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    program_id: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    trainer_id: text("trainer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    price_paid_cents: integer("price_paid_cents").notNull(),
    stripe_session_id: text("stripe_session_id").notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("enrollments_client_program_idx").on(
      table.client_id,
      table.program_id
    ),
    uniqueIndex("enrollments_stripe_session_idx").on(table.stripe_session_id),
  ]
);

export const lesson_progress = pgTable(
  "lesson_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    client_id: text("client_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    lesson_id: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    program_id: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    completed: boolean("completed").notNull().default(false),
    completed_at: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("lesson_progress_client_lesson_idx").on(
      table.client_id,
      table.lesson_id
    ),
  ]
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    client_id: text("client_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    trainer_id: text("trainer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    scheduled_at: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    duration_minutes: integer("duration_minutes").notNull().default(60),
    price_paid_cents: integer("price_paid_cents").notNull(),
    status: text("status").notNull().default("confirmed"),
    focus_note: text("focus_note").notNull().default(""),
    stream_call_id: text("stream_call_id").notNull(),
    stripe_session_id: text("stripe_session_id").notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("bookings_trainer_slot_active_idx")
      .on(table.trainer_id, table.scheduled_at)
      .where(sql`${table.status} != 'cancelled'`),
    uniqueIndex("bookings_stream_call_idx").on(table.stream_call_id),
    uniqueIndex("bookings_stripe_session_idx").on(table.stripe_session_id),
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stripe_session_id: text("stripe_session_id").notNull(),
    stripe_payment_intent_id: text("stripe_payment_intent_id"),
    payer_id: text("payer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    trainer_id: text("trainer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    reference_id: uuid("reference_id"),
    amount_cents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    status: text("status").notNull().default("paid"),
    created_at: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("payments_stripe_session_idx").on(table.stripe_session_id),
    index("payments_trainer_created_idx").on(table.trainer_id, table.created_at),
  ]
);

export type ProfileRow = typeof profiles.$inferSelect;
export type NewProfileRow = typeof profiles.$inferInsert;
export type ProgramRow = typeof programs.$inferSelect;
export type LessonRow = typeof lessons.$inferSelect;
export type EnrollmentRow = typeof enrollments.$inferSelect;
export type BookingRow = typeof bookings.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
