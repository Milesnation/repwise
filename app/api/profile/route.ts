import { NextResponse, connection } from "next/server";
import { eq } from "drizzle-orm";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth, isNeonAuthConfigured } from "@/lib/auth/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { profiles } from "@/lib/db/schema";

export async function GET() {
  await connection();

  if (!isNeonAuthConfigured()) {
    return NextResponse.json({ user: null, profile: null, isAdmin: false }, { status: 200 });
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        user: session.user,
        profile: null,
        isAdmin: isAdminAccount({ email: session.user.email }),
      },
      { status: 200 }
    );
  }

  try {
    const rows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1);

    const profile = rows[0] ?? null;
    return NextResponse.json({
      user: session.user,
      profile,
      isAdmin: isAdminAccount({
        email: session.user.email,
        role: profile?.role,
      }),
    });
  } catch (err) {
    console.error("[api/profile] Failed to fetch profile:", err);
    return NextResponse.json(
      {
        user: session.user,
        profile: null,
        isAdmin: isAdminAccount({ email: session.user.email }),
      },
      { status: 200 }
    );
  }
}
