import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import {
  trainerBookingsQuery,
  trainerEnrollmentsQuery,
  trainerPaymentsQuery,
} from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";

const bodySchema = z.object({
  userId: z.string().min(1),
  stream: z.enum(["payments", "bookings", "enrollments"]).optional(),
});

export async function POST(request: Request) {
  if (!isRealtimeConfigured()) {
    return NextResponse.json(
      { error: "Neon Realtime is not configured." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Enforce session identity matches page owner to prevent stale-tab cross-account leaks
  if (parsed.data.userId !== session.user.id) {
    return NextResponse.json({ error: "Session mismatch" }, { status: 401 });
  }

  const rt = getRealtime();
  const trainerId = session.user.id;

  if (parsed.data.stream === "payments") {
    const sealed = await rt.seal({ query: trainerPaymentsQuery(trainerId) });
    return NextResponse.json(sealed, {
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (parsed.data.stream === "bookings") {
    const sealed = await rt.seal({ query: trainerBookingsQuery(trainerId) });
    return NextResponse.json(sealed, {
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (parsed.data.stream === "enrollments") {
    const sealed = await rt.seal({ query: trainerEnrollmentsQuery(trainerId) });
    return NextResponse.json(sealed, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const [payments, bookings, enrollments] = await Promise.all([
    rt.seal({ query: trainerPaymentsQuery(trainerId) }),
    rt.seal({ query: trainerBookingsQuery(trainerId) }),
    rt.seal({ query: trainerEnrollmentsQuery(trainerId) }),
  ]);

  return NextResponse.json(
    { payments, bookings, enrollments },
    { headers: { "Cache-Control": "no-store" } }
  );
}
