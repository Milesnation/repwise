import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookings, enrollments, payments, profiles, programs } from "@/lib/db/schema";
import { getStripe } from "@/lib/stripe/client";
import { ensureDirectChannel, isStreamConfigured } from "@/lib/stream/server";

export interface FulfillmentResult {
  status: "fulfilled" | "refunded_conflict" | "refunded_duplicate" | "unpaid";
  kind: "program" | "booking";
  stripeSessionId: string;
  amountCents: number;
  trainerId: string;
  trainerName: string;
  trainerAvatar: string;
  programSlug?: string;
  programTitle?: string;
  programCover?: string;
  bookingId?: string;
  streamCallId?: string;
  scheduledAt?: string;
  focusNote?: string;
  message?: string;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

export async function fulfillCheckoutSession(
  stripeSessionId: string
): Promise<FulfillmentResult> {
  const stripe = getStripe();

  Sentry.addBreadcrumb({
    category: "stripe",
    message: `Fulfilling Stripe checkout session ${stripeSessionId}`,
    level: "info",
  });

  const session = await stripe.checkout.sessions.retrieve(stripeSessionId);
  const metadata = session.metadata ?? {};
  const kind = metadata.kind === "booking" ? "booking" : "program";
  const clientId = metadata.clientId;
  const trainerId = metadata.trainerId;
  const programId = metadata.programId;
  const scheduledAtIso = metadata.scheduledAt;
  const focusNote = metadata.focusNote ?? "1-on-1 personal coaching session";
  const amountCents = session.amount_total ?? 0;
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  if (!clientId || !trainerId) {
    throw new Error("Stripe session missing required metadata (clientId/trainerId).");
  }

  const [trainerRow] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, trainerId))
    .limit(1);

  const trainerName = trainerRow?.display_name ?? "Repwise Coach";
  const trainerAvatar = trainerRow?.avatar_url ?? "/images/coach-marcus.jpg";

  if (session.payment_status !== "paid") {
    return {
      status: "unpaid",
      kind,
      stripeSessionId,
      amountCents,
      trainerId,
      trainerName,
      trainerAvatar,
      message: "Payment has not settled yet.",
    };
  }

  // 1. Idempotency check: if already recorded in payments, return existing fulfillment
  const [existingPayment] = await db
    .select()
    .from(payments)
    .where(eq(payments.stripe_session_id, stripeSessionId))
    .limit(1);

  if (existingPayment) {
    if (existingPayment.status === "refunded") {
      return {
        status: kind === "booking" ? "refunded_conflict" : "refunded_duplicate",
        kind,
        stripeSessionId,
        amountCents: existingPayment.amount_cents,
        trainerId,
        trainerName,
        trainerAvatar,
        message:
          kind === "booking"
            ? "That time slot was just claimed by another athlete. We automatically initiated a full refund."
            : "You were already enrolled in this program. Duplicate payment was automatically refunded.",
      };
    }

    if (kind === "program" && programId) {
      const [prog] = await db
        .select()
        .from(programs)
        .where(eq(programs.id, programId))
        .limit(1);

      return {
        status: "fulfilled",
        kind: "program",
        stripeSessionId,
        amountCents: existingPayment.amount_cents,
        trainerId,
        trainerName,
        trainerAvatar,
        programSlug: prog?.slug,
        programTitle: prog?.title,
        programCover: prog?.cover_image_url,
      };
    }

    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.stripe_session_id, stripeSessionId))
      .limit(1);

    return {
      status: "fulfilled",
      kind: "booking",
      stripeSessionId,
      amountCents: existingPayment.amount_cents,
      trainerId,
      trainerName,
      trainerAvatar,
      bookingId: booking?.id,
      streamCallId: booking?.stream_call_id,
      scheduledAt: booking?.scheduled_at.toISOString(),
      focusNote: booking?.focus_note,
    };
  }

  // 2. Transactional fulfillment with conflict-safe automatic refund
  if (kind === "program") {
    if (!programId) {
      throw new Error("Program checkout missing programId metadata.");
    }

    const [prog] = await db
      .select()
      .from(programs)
      .where(eq(programs.id, programId))
      .limit(1);

    if (!prog) {
      throw new Error("Purchased program no longer exists.");
    }

    const txOutcome = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(enrollments)
        .values({
          client_id: clientId,
          program_id: prog.id,
          trainer_id: trainerId,
          price_paid_cents: amountCents,
          stripe_session_id: stripeSessionId,
        })
        .onConflictDoNothing({
          target: [enrollments.client_id, enrollments.program_id],
        })
        .returning({ id: enrollments.id });

      if (inserted.length === 0) {
        await tx
          .insert(payments)
          .values({
            stripe_session_id: stripeSessionId,
            stripe_payment_intent_id: paymentIntentId,
            payer_id: clientId,
            trainer_id: trainerId,
            kind: "program",
            reference_id: prog.id,
            amount_cents: amountCents,
            currency: session.currency ?? "usd",
            status: "refunded",
          })
          .onConflictDoNothing();
        return { duplicate: true as const };
      }

      await tx
        .insert(payments)
        .values({
          stripe_session_id: stripeSessionId,
          stripe_payment_intent_id: paymentIntentId,
          payer_id: clientId,
          trainer_id: trainerId,
          kind: "program",
          reference_id: inserted[0].id,
          amount_cents: amountCents,
          currency: session.currency ?? "usd",
          status: "paid",
        })
        .onConflictDoNothing();

      return { duplicate: false as const, enrollmentId: inserted[0].id };
    });

    if (txOutcome.duplicate) {
      if (paymentIntentId) {
        await stripe.refunds
          .create(
            { payment_intent: paymentIntentId },
            { idempotencyKey: `refund-duplicate-program-${stripeSessionId}` }
          )
          .catch((err) => {
            Sentry.captureException(err, {
              tags: { feature: "stripe", reason: "duplicate_program_refund" },
            });
          });
      }

      return {
        status: "refunded_duplicate",
        kind: "program",
        stripeSessionId,
        amountCents,
        trainerId,
        trainerName,
        trainerAvatar,
        programSlug: prog.slug,
        programTitle: prog.title,
        programCover: prog.cover_image_url,
        message:
          "You already owned this program — your duplicate checkout was automatically refunded.",
      };
    }

    await bestEffortEnsureDm(clientId, trainerId);

    return {
      status: "fulfilled",
      kind: "program",
      stripeSessionId,
      amountCents,
      trainerId,
      trainerName,
      trainerAvatar,
      programSlug: prog.slug,
      programTitle: prog.title,
      programCover: prog.cover_image_url,
    };
  }

  // Booking fulfillment
  if (!scheduledAtIso) {
    throw new Error("Booking checkout missing scheduledAt metadata.");
  }

  const scheduledAt = new Date(scheduledAtIso);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new Error("Invalid scheduledAt timestamp in Stripe metadata.");
  }

  const streamCallId = `repwise-booking-${crypto.randomUUID().slice(0, 16)}`;

  try {
    const createdBooking = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(bookings)
        .values({
          client_id: clientId,
          trainer_id: trainerId,
          scheduled_at: scheduledAt,
          duration_minutes: 60,
          price_paid_cents: amountCents,
          status: "confirmed",
          focus_note: focusNote,
          stream_call_id: streamCallId,
          stripe_session_id: stripeSessionId,
        })
        .returning();

      await tx.insert(payments).values({
        stripe_session_id: stripeSessionId,
        stripe_payment_intent_id: paymentIntentId,
        payer_id: clientId,
        trainer_id: trainerId,
        kind: "booking",
        reference_id: inserted.id,
        amount_cents: amountCents,
        currency: session.currency ?? "usd",
        status: "paid",
      });

      return inserted;
    });

    await bestEffortEnsureDm(clientId, trainerId);

    return {
      status: "fulfilled",
      kind: "booking",
      stripeSessionId,
      amountCents,
      trainerId,
      trainerName,
      trainerAvatar,
      bookingId: createdBooking.id,
      streamCallId: createdBooking.stream_call_id,
      scheduledAt: createdBooking.scheduled_at.toISOString(),
      focusNote: createdBooking.focus_note,
    };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      // Check if it was the same stripe_session_id racing (webhook + success page simultaneously)
      const [alreadyCreated] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.stripe_session_id, stripeSessionId))
        .limit(1);

      if (alreadyCreated) {
        return {
          status: "fulfilled",
          kind: "booking",
          stripeSessionId,
          amountCents,
          trainerId,
          trainerName,
          trainerAvatar,
          bookingId: alreadyCreated.id,
          streamCallId: alreadyCreated.stream_call_id,
          scheduledAt: alreadyCreated.scheduled_at.toISOString(),
          focusNote: alreadyCreated.focus_note,
        };
      }

      // Slot was genuinely claimed by another athlete -> automatic idempotent refund
      if (paymentIntentId) {
        await stripe.refunds
          .create(
            { payment_intent: paymentIntentId },
            { idempotencyKey: `refund-booking-conflict-${stripeSessionId}` }
          )
          .catch((refundErr) => {
            Sentry.captureException(refundErr, {
              tags: { feature: "stripe", reason: "booking_conflict_refund" },
            });
          });
      }

      await db
        .insert(payments)
        .values({
          stripe_session_id: stripeSessionId,
          stripe_payment_intent_id: paymentIntentId,
          payer_id: clientId,
          trainer_id: trainerId,
          kind: "booking",
          reference_id: null,
          amount_cents: amountCents,
          currency: session.currency ?? "usd",
          status: "refunded",
        })
        .onConflictDoNothing();

      Sentry.captureMessage("Booking slot conflict resolved with automatic refund", {
        level: "warning",
        tags: { feature: "stripe", trainerId },
      });

      return {
        status: "refunded_conflict",
        kind: "booking",
        stripeSessionId,
        amountCents,
        trainerId,
        trainerName,
        trainerAvatar,
        scheduledAt: scheduledAt.toISOString(),
        message:
          "That 60-minute slot was just booked by another athlete. We automatically initiated a full Stripe refund.",
      };
    }

    throw err;
  }
}

async function bestEffortEnsureDm(clientId: string, trainerId: string) {
  if (!isStreamConfigured() || clientId === trainerId) return;
  try {
    const [clientRows, trainerRows] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.id, clientId)).limit(1),
      db.select().from(profiles).where(eq(profiles.id, trainerId)).limit(1),
    ]);
    if (clientRows[0] && trainerRows[0]) {
      await ensureDirectChannel(clientRows[0], trainerRows[0]);
    }
  } catch (err) {
    Sentry.captureException(err, {
      tags: { feature: "stream", phase: "post_checkout_dm" },
    });
  }
}

export async function isSlotAvailable(
  trainerId: string,
  scheduledAt: Date
): Promise<boolean> {
  const existing = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.trainer_id, trainerId),
        eq(bookings.scheduled_at, scheduledAt)
      )
    )
    .limit(1);

  if (existing.length === 0) return true;

  const [row] = await db
    .select({ status: bookings.status })
    .from(bookings)
    .where(eq(bookings.id, existing[0].id))
    .limit(1);

  return row?.status === "cancelled";
}
