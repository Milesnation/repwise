import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { generateCoachingAdvice, isAiGatewayConfigured } from "@/lib/ai";
import { db } from "@/lib/db";
import { profiles, programs } from "@/lib/db/schema";

const coachSchema = z.object({
  goal: z.string().trim().min(3, "Goal must be at least 3 characters").max(500),
});

export async function POST(request: Request) {
  if (!isAiGatewayConfigured()) {
    return NextResponse.json(
      { error: "Neon AI Gateway is not configured." },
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

  const parsed = coachSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid goal" },
      { status: 400 }
    );
  }

  const [profileRows, catalogRows] = await Promise.all([
    db
      .select({ display_name: profiles.display_name })
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
    db
      .select({
        title: programs.title,
        slug: programs.slug,
        category: programs.category,
        level: programs.level,
        price_cents: programs.price_cents,
      })
      .from(programs)
      .where(eq(programs.published, true))
      .orderBy(desc(programs.created_at))
      .limit(8),
  ]);

  const result = await generateCoachingAdvice({
    athleteName: profileRows[0]?.display_name ?? session.user.name ?? "Athlete",
    goal: parsed.data.goal,
    programsCatalog: catalogRows,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, recoveryUrl: result.recoveryUrl },
      { status: result.status }
    );
  }

  return NextResponse.json({
    modelId: result.modelId,
    recommendation: result.recommendation,
  });
}
