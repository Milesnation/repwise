import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { bookings, profiles } from "@/lib/db/schema";
import {
  buildDeterministicRoomId,
  createStreamUserToken,
  ensureVideoCall,
  getStreamApiKey,
  isStreamConfigured,
  toStreamUserId,
} from "@/lib/stream/server";

const bodySchema = z.object({
  bookingId: z.string().trim().min(1).optional(),
  targetUserId: z.string().trim().min(1).optional(),
  focusNote: z.string().trim().max(300).optional(),
});

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (!isStreamConfigured()) {
    return NextResponse.json(
      { error: "Stream Video is not configured." },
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid call request" },
      { status: 400 }
    );
  }

  const [myRows] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
  ]);

  const myProfile = myRows[0] ?? {
    id: session.user.id,
    display_name:
      session.user.name || session.user.email.split("@")[0] || "Repwise User",
    avatar_url: session.user.image || "/images/coach-kenji.jpg",
    role: "client",
    specialty: "",
  };

  let callId = "";
  let focusNote = parsed.data.focusNote || "1-on-1 Coaching Session";
  let scheduledLabel = "Live Instant Room";
  let counterpartProfile: {
    id: string;
    display_name: string;
    avatar_url: string;
    specialty: string;
    role: string;
  } | null = null;

  const { bookingId, targetUserId } = parsed.data;

  // 1. Real DB booking UUID lookup with strict participant authorization
  if (bookingId && UUID_REGEX.test(bookingId)) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (
      booking.client_id !== session.user.id &&
      booking.trainer_id !== session.user.id
    ) {
      return NextResponse.json(
        { error: "You are not a participant in this coaching session." },
        { status: 403 }
      );
    }

    if (booking.status === "cancelled") {
      return NextResponse.json(
        { error: "This coaching booking was cancelled." },
        { status: 400 }
      );
    }

    const otherId =
      booking.client_id === session.user.id
        ? booking.trainer_id
        : booking.client_id;

    const [other] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, otherId))
      .limit(1);

    if (!other) {
      return NextResponse.json(
        { error: "Session participant not found." },
        { status: 404 }
      );
    }

    callId = booking.stream_call_id;
    focusNote = booking.focus_note || focusNote;
    scheduledLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(booking.scheduled_at);
    counterpartProfile = other;
  } else {
    // 2. Direct 1-on-1 call by targetUserId, `coach-<id>` slug, or demo booking fallback
    let resolvedTargetId = targetUserId ?? "";

    if (!resolvedTargetId && bookingId) {
      if (bookingId.startsWith("coach-")) {
        resolvedTargetId = bookingId.slice("coach-".length);
      } else if (bookingId === "bk-101") {
        resolvedTargetId = "trainer-marcus";
      } else if (bookingId === "bk-102") {
        resolvedTargetId = "trainer-elena";
      } else if (bookingId === "bk-103") {
        resolvedTargetId = "trainer-kenji";
      }
    }

    if (!resolvedTargetId || resolvedTargetId === session.user.id) {
      return NextResponse.json(
        { error: "Missing valid coaching participant for call room." },
        { status: 400 }
      );
    }

    const [target] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, resolvedTargetId))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Coaching participant not found." },
        { status: 404 }
      );
    }

    callId = buildDeterministicRoomId("repwise-call", myProfile.id, target.id);
    counterpartProfile = target;
  }

  try {
    const created = await ensureVideoCall({
      callId,
      creator: myProfile,
      participants: [myProfile, counterpartProfile],
      focusNote,
    });

    const token = createStreamUserToken(myProfile.id);

    return NextResponse.json(
      {
        apiKey: getStreamApiKey(),
        token,
        callId: created.callId,
        callType: created.callType,
        focusNote,
        scheduledLabel,
        user: {
          id: toStreamUserId(myProfile.id),
          name: myProfile.display_name,
          image: myProfile.avatar_url,
        },
        counterpart: {
          id: counterpartProfile.id,
          streamId: toStreamUserId(counterpartProfile.id),
          display_name: counterpartProfile.display_name,
          avatar_url: counterpartProfile.avatar_url,
          specialty: counterpartProfile.specialty || "Repwise Coach",
          role: counterpartProfile.role,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[api/stream/call] Failed to prepare Stream Video call:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to create Stream Video room.",
      },
      { status: 500 }
    );
  }
}
