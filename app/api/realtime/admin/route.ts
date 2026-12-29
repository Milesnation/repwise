import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import {
  allBookingsQuery,
  allEnrollmentsQuery,
  allPaymentsQuery,
  allProfilesQuery,
  allProgramsQuery,
} from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";

const bodySchema = z.object({
  userId: z.string().min(1),
  stream: z
    .enum(["payments", "bookings", "enrollments", "programs", "profiles"])
    .optional(),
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

  if (parsed.data.userId !== session.user.id) {
    return NextResponse.json({ error: "Session mismatch" }, { status: 401 });
  }

  const [profile] = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, session.user.id))
    .limit(1);

  const isAdmin = isAdminAccount({
    email: session.user.email,
    role: profile?.role,
  });

  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const rt = getRealtime();

  switch (parsed.data.stream) {
    case "payments":
      return NextResponse.json(await rt.seal({ query: allPaymentsQuery() }), {
        headers: { "Cache-Control": "no-store" },
      });
    case "bookings":
      return NextResponse.json(await rt.seal({ query: allBookingsQuery() }), {
        headers: { "Cache-Control": "no-store" },
      });
    case "enrollments":
      return NextResponse.json(
        await rt.seal({ query: allEnrollmentsQuery() }),
        { headers: { "Cache-Control": "no-store" } }
      );
    case "programs":
      return NextResponse.json(await rt.seal({ query: allProgramsQuery() }), {
        headers: { "Cache-Control": "no-store" },
      });
    case "profiles":
      return NextResponse.json(await rt.seal({ query: allProfilesQuery() }), {
        headers: { "Cache-Control": "no-store" },
      });
    default: {
      const [
        paymentsSealed,
        bookingsSealed,
        enrollmentsSealed,
        programsSealed,
        profilesSealed,
      ] = await Promise.all([
        rt.seal({ query: allPaymentsQuery() }),
        rt.seal({ query: allBookingsQuery() }),
        rt.seal({ query: allEnrollmentsQuery() }),
        rt.seal({ query: allProgramsQuery() }),
        rt.seal({ query: allProfilesQuery() }),
      ]);

      return NextResponse.json(
        {
          payments: paymentsSealed,
          bookings: bookingsSealed,
          enrollments: enrollmentsSealed,
          programs: programsSealed,
          profiles: profilesSealed,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  }
}
