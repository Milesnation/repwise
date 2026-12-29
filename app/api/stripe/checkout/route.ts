import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { enrollments, profiles, programs } from "@/lib/db/schema";
import { getStripe, isStripeConfigured } from "@/lib/stripe/client";
import { isSlotAvailable } from "@/lib/stripe/fulfill";

const checkoutSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("program"),
    programId: z.string().uuid("Invalid program ID"),
  }),
  z.object({
    kind: z.literal("booking"),
    trainerId: z.string().min(1, "Trainer ID is required"),
    scheduledAt: z.string().datetime("Invalid ISO timestamp"),
    focusNote: z.string().trim().max(300).optional(),
  }),
]);

export async function POST(request: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is not configured. Add STRIPE_SECRET_KEY in .env." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Please sign in to complete checkout." },
      { status: 401 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload" },
      { status: 400 }
    );
  }

  // Ensure buyer has a profile row (auto-create client profile if they skipped onboarding)
  const existingProfile = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, session.user.id))
    .limit(1);

  if (existingProfile.length === 0) {
    await db
      .insert(profiles)
      .values({
        id: session.user.id,
        role: "client",
        display_name:
          session.user.name || session.user.email.split("@")[0] || "Athlete",
        email: session.user.email,
        avatar_url: session.user.image || "/images/coach-kenji.jpg",
      })
      .onConflictDoNothing();
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
    new URL(request.url).origin;
  const stripe = getStripe();

  try {
    if (parsed.data.kind === "program") {
      const [program] = await db
        .select()
        .from(programs)
        .where(eq(programs.id, parsed.data.programId))
        .limit(1);

      if (!program || !program.published) {
        return NextResponse.json(
          { error: "Program not found or unavailable." },
          { status: 404 }
        );
      }

      if (program.trainer_id === session.user.id) {
        return NextResponse.json(
          { error: "You cannot purchase your own workout program." },
          { status: 400 }
        );
      }

      const alreadyEnrolled = await db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.client_id, session.user.id),
            eq(enrollments.program_id, program.id)
          )
        )
        .limit(1);

      if (alreadyEnrolled.length > 0) {
        return NextResponse.json(
          { error: "You are already enrolled in this program." },
          { status: 409 }
        );
      }

      const checkoutSession = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: session.user.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: program.price_cents,
              product_data: {
                name: program.title,
                description:
                  program.short_tagline ||
                  `${program.category} · ${program.level} Workout Program`,
              },
            },
          },
        ],
        metadata: {
          kind: "program",
          clientId: session.user.id,
          trainerId: program.trainer_id,
          programId: program.id,
        },
        success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/checkout/cancel?from=${encodeURIComponent(`/programs/${program.slug}`)}`,
      });

      return NextResponse.json({
        url: checkoutSession.url,
        sessionId: checkoutSession.id,
      });
    }

    // 1-on-1 Coaching Booking Checkout
    const [trainer] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, parsed.data.trainerId))
      .limit(1);

    if (!trainer || trainer.role !== "trainer") {
      return NextResponse.json({ error: "Trainer not found." }, { status: 404 });
    }

    if (trainer.id === session.user.id) {
      return NextResponse.json(
        { error: "You cannot book a 1-on-1 session with yourself." },
        { status: 400 }
      );
    }

    const scheduledAt = new Date(parsed.data.scheduledAt);
    const available = await isSlotAvailable(trainer.id, scheduledAt);
    if (!available) {
      return NextResponse.json(
        { error: "This time slot was just booked. Please pick another time." },
        { status: 409 }
      );
    }

    const rateCents =
      trainer.session_rate_cents > 0 ? trainer.session_rate_cents : 9500;
    const formattedDate = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(scheduledAt);

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: rateCents,
            product_data: {
              name: `1-on-1 Coaching with ${trainer.display_name}`,
              description: `60-minute live video session · ${formattedDate} UTC`,
            },
          },
        },
      ],
      metadata: {
        kind: "booking",
        clientId: session.user.id,
        trainerId: trainer.id,
        scheduledAt: scheduledAt.toISOString(),
        focusNote:
          parsed.data.focusNote?.trim() || "1-on-1 personal coaching session",
      },
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout/cancel?from=${encodeURIComponent(`/trainers/${trainer.id}`)}`,
    });

    return NextResponse.json({
      url: checkoutSession.url,
      sessionId: checkoutSession.id,
    });
  } catch (err) {
    Sentry.captureException(err, { tags: { feature: "stripe" } });
    console.error("[api/stripe/checkout] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not create Stripe Checkout session.",
      },
      { status: 500 }
    );
  }
}
