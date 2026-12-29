import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import {
  ensureDirectChannel,
  isStreamConfigured,
  toStreamUserId,
} from "@/lib/stream/server";

const bodySchema = z.object({
  targetUserId: z.string().trim().min(1, "targetUserId is required"),
});

export async function POST(request: Request) {
  if (!isStreamConfigured()) {
    return NextResponse.json(
      { error: "Stream is not configured." },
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
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  if (parsed.data.targetUserId === session.user.id) {
    return NextResponse.json(
      { error: "You cannot start a direct message with yourself." },
      { status: 400 }
    );
  }

  const [myRows, targetRows] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
    db
      .select()
      .from(profiles)
      .where(eq(profiles.id, parsed.data.targetUserId))
      .limit(1),
  ]);

  const targetProfile = targetRows[0];
  if (!targetProfile) {
    return NextResponse.json(
      { error: "Recipient profile not found." },
      { status: 404 }
    );
  }

  const myProfile = myRows[0] ?? {
    id: session.user.id,
    display_name:
      session.user.name || session.user.email.split("@")[0] || "Repwise User",
    avatar_url: session.user.image || "/images/coach-kenji.jpg",
    role: "client",
    specialty: "",
  };

  try {
    const channel = await ensureDirectChannel(myProfile, targetProfile);
    return NextResponse.json({
      channelId: channel.channelId,
      cid: channel.cid,
      target: {
        id: targetProfile.id,
        streamId: toStreamUserId(targetProfile.id),
        display_name: targetProfile.display_name,
        avatar_url: targetProfile.avatar_url,
        specialty: targetProfile.specialty,
        role: targetProfile.role,
      },
    });
  } catch (err) {
    console.error("[api/stream/channel] Failed to create DM channel:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not start Stream chat channel.",
      },
      { status: 500 }
    );
  }
}
