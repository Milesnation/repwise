import { NextResponse } from "next/server";
import { desc, eq, ne, or } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { bookings, profiles } from "@/lib/db/schema";
import {
  createStreamUserToken,
  getStreamApiKey,
  isStreamConfigured,
  toStreamUserId,
  upsertStreamProfiles,
} from "@/lib/stream/server";

export async function POST() {
  if (!isStreamConfigured()) {
    return NextResponse.json(
      {
        error:
          "Stream is not configured. Add NEXT_PUBLIC_STREAM_API_KEY and STREAM_API_SECRET to .env.",
      },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [myRows, contactRows, bookingRows] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
    db
      .select({
        id: profiles.id,
        role: profiles.role,
        display_name: profiles.display_name,
        avatar_url: profiles.avatar_url,
        specialty: profiles.specialty,
        headline: profiles.headline,
        session_rate_cents: profiles.session_rate_cents,
      })
      .from(profiles)
      .where(ne(profiles.id, session.user.id))
      .orderBy(desc(profiles.created_at))
      .limit(40),
    db
      .select({
        id: bookings.id,
        client_id: bookings.client_id,
        trainer_id: bookings.trainer_id,
        scheduled_at: bookings.scheduled_at,
        status: bookings.status,
        stream_call_id: bookings.stream_call_id,
      })
      .from(bookings)
      .where(
        or(
          eq(bookings.client_id, session.user.id),
          eq(bookings.trainer_id, session.user.id)
        )
      )
      .orderBy(desc(bookings.scheduled_at))
      .limit(25),
  ]);

  const myProfile = myRows[0] ?? {
    id: session.user.id,
    role: "client",
    display_name:
      session.user.name || session.user.email.split("@")[0] || "Repwise User",
    avatar_url: session.user.image || "/images/coach-kenji.jpg",
    specialty: "",
  };

  try {
    await upsertStreamProfiles([myProfile]);
    const token = createStreamUserToken(myProfile.id);

    return NextResponse.json(
      {
        apiKey: getStreamApiKey(),
        token,
        user: {
          id: toStreamUserId(myProfile.id),
          rawId: myProfile.id,
          name: myProfile.display_name,
          image: myProfile.avatar_url,
          role: myProfile.role,
          specialty: myProfile.specialty,
        },
        contacts: contactRows.map((c) => ({
          id: c.id,
          streamId: toStreamUserId(c.id),
          role: c.role,
          display_name: c.display_name,
          avatar_url: c.avatar_url,
          specialty: c.specialty || (c.role === "trainer" ? "Personal Trainer" : "Repwise Client"),
          headline: c.headline,
          session_rate_cents: c.session_rate_cents,
        })),
        bookings: bookingRows.filter((b) => b.status === "confirmed"),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[api/stream/token] Failed to issue Stream token:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to initialize Stream session.",
      },
      { status: 500 }
    );
  }
}
