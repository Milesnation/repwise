import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { bookings, profiles } from "@/lib/db/schema";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const patchBookingSchema = z.object({
  status: z.enum(["confirmed", "completed", "cancelled"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [callerProfile] = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, session.user.id))
    .limit(1);

  if (
    !isAdminAccount({ email: session.user.email, role: callerProfile?.role })
  ) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid booking id" }, { status: 400 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchBookingSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid booking status" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(bookings)
    .set({ status: parsed.data.status })
    .where(eq(bookings.id, id))
    .returning({
      id: bookings.id,
      status: bookings.status,
      txid: sql<string>`pg_current_xact_id()::text`,
    });

  if (!updated) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ booking: updated, txid: updated.txid });
}
