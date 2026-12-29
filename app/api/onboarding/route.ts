import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth, isNeonAuthConfigured } from "@/lib/auth/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { profiles } from "@/lib/db/schema";

const onboardingSchema = z
  .object({
    role: z.enum(["client", "trainer"]),
    display_name: z.string().trim().min(2, "Display name must be at least 2 characters").max(80),
    avatar_url: z.string().trim().max(500).optional(),
    headline: z.string().trim().max(160).optional(),
    specialty: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(1200).optional(),
    location: z.string().trim().max(100).optional(),
    session_rate_cents: z.number().int().min(0).max(500_000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "trainer") {
      if (!data.headline || data.headline.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["headline"],
          message: "Please add a short coaching headline.",
        });
      }
      if (!data.specialty || data.specialty.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["specialty"],
          message: "Please choose your primary specialty.",
        });
      }
      if (
        data.session_rate_cents === undefined ||
        data.session_rate_cents < 2000 ||
        data.session_rate_cents > 500_000
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["session_rate_cents"],
          message: "1-on-1 rate must be between $20 and $5,000.",
        });
      }
    }
  });

export async function POST(request: Request) {
  if (!isNeonAuthConfigured()) {
    return NextResponse.json(
      { error: "Neon Auth is not configured yet. Set NEON_AUTH_BASE_URL in .env." },
      { status: 503 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet. Set DATABASE_URL in .env." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid onboarding input",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const fallbackAvatar =
    session.user.image ||
    (input.role === "trainer"
      ? "/images/coach-marcus.jpg"
      : "/images/coach-kenji.jpg");

  const values = {
    id: session.user.id,
    role: input.role,
    display_name: input.display_name,
    email: session.user.email,
    avatar_url: input.avatar_url?.trim() || fallbackAvatar,
    headline: input.role === "trainer" ? (input.headline ?? "") : "",
    specialty: input.role === "trainer" ? (input.specialty ?? "") : "",
    bio: input.role === "trainer" ? (input.bio ?? "") : "",
    location: input.location ?? "",
    session_rate_cents:
      input.role === "trainer" ? (input.session_rate_cents ?? 9500) : 0,
  };

  try {
    const existing = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1);

    const [saved] =
      existing.length > 0
        ? await db
            .update(profiles)
            .set({
              role: values.role,
              display_name: values.display_name,
              email: values.email,
              avatar_url: values.avatar_url,
              headline: values.headline,
              specialty: values.specialty,
              bio: values.bio,
              location: values.location,
              session_rate_cents: values.session_rate_cents,
            })
            .where(eq(profiles.id, session.user.id))
            .returning()
        : await db.insert(profiles).values(values).returning();

    return NextResponse.json({ profile: saved }, { status: 200 });
  } catch (err) {
    console.error("[api/onboarding] Failed to save profile:", err);
    return NextResponse.json(
      { error: "Unable to save profile. Verify database schema is pushed." },
      { status: 500 }
    );
  }
}
