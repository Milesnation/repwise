import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount, isAdminEmail } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";

const patchUserSchema = z.object({
  role: z.enum(["client", "trainer", "admin"]),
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

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchUserSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid role" },
      { status: 400 }
    );
  }

  if (
    id === session.user.id &&
    parsed.data.role !== "admin" &&
    !isAdminEmail(session.user.email)
  ) {
    return NextResponse.json(
      { error: "You cannot remove your own admin privileges." },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(profiles)
    .set({ role: parsed.data.role })
    .where(eq(profiles.id, id))
    .returning({
      id: profiles.id,
      display_name: profiles.display_name,
      role: profiles.role,
      txid: sql<string>`pg_current_xact_id()::text`,
    });

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user: updated, txid: updated.txid });
}
