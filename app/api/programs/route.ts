import { NextResponse, connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { lessons, profiles, programs } from "@/lib/db/schema";

const createProgramSchema = z.object({
  title: z.string().trim().min(3).max(120),
  short_tagline: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().min(5).max(3000),
  category: z.enum(["Strength", "Mobility", "Conditioning", "HIIT"]),
  level: z
    .enum(["Beginner", "Intermediate", "Advanced", "All Levels"])
    .optional()
    .default("All Levels"),
  cover_image_url: z.string().trim().min(1).max(600).default("/images/program-strength.jpg"),
  price_cents: z.number().int().min(0).max(500_000),
  published: z.boolean().optional().default(true),
  outcomes: z.array(z.string().trim().min(1)).optional().default([]),
  equipment: z.array(z.string().trim().min(1)).optional().default([]),
});

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `${base || "program"}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function GET() {
  await connection();
  const rows = await db
    .select({
      id: programs.id,
      trainer_id: programs.trainer_id,
      slug: programs.slug,
      title: programs.title,
      short_tagline: programs.short_tagline,
      description: programs.description,
      category: programs.category,
      level: programs.level,
      cover_image_url: programs.cover_image_url,
      price_cents: programs.price_cents,
      published: programs.published,
      created_at: programs.created_at,
      trainer_name: profiles.display_name,
      trainer_avatar: profiles.avatar_url,
    })
    .from(programs)
    .leftJoin(profiles, eq(profiles.id, programs.trainer_id))
    .where(eq(programs.published, true))
    .orderBy(desc(programs.created_at));

  const lessonCounts = await db
    .select({
      program_id: lessons.program_id,
      count: sql<number>`count(*)::int`,
    })
    .from(lessons)
    .groupBy(lessons.program_id);

  const countMap = new Map(lessonCounts.map((r) => [r.program_id, r.count]));

  return NextResponse.json({
    programs: rows.map((row) => ({
      ...row,
      lesson_count: countMap.get(row.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profile] = await db
    .select({ id: profiles.id, role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, session.user.id))
    .limit(1);

  const isAdmin = isAdminAccount({
    email: session.user.email,
    role: profile?.role,
  });

  if (!profile || (profile.role !== "trainer" && !isAdmin)) {
    return NextResponse.json(
      { error: "Only trainers can create workout programs." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createProgramSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid program payload" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(programs)
    .values({
      trainer_id: profile.id,
      slug: slugify(parsed.data.title),
      title: parsed.data.title,
      short_tagline: parsed.data.short_tagline,
      description: parsed.data.description,
      category: parsed.data.category,
      level: parsed.data.level,
      cover_image_url: parsed.data.cover_image_url,
      price_cents: parsed.data.price_cents,
      published: parsed.data.published,
      outcomes: parsed.data.outcomes,
      equipment: parsed.data.equipment,
    })
    .returning({
      id: programs.id,
      slug: programs.slug,
      title: programs.title,
      txid: sql<string>`pg_current_xact_id()::text`,
    });

  return NextResponse.json({ program: created, txid: created.txid }, { status: 201 });
}
