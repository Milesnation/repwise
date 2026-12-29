import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { lessons, profiles, programs } from "@/lib/db/schema";

const patchProgramSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  short_tagline: z.string().trim().max(220).optional(),
  description: z.string().trim().min(5).max(3000).optional(),
  category: z.enum(["Strength", "Mobility", "Conditioning", "HIIT"]).optional(),
  level: z
    .enum(["Beginner", "Intermediate", "Advanced", "All Levels"])
    .optional(),
  cover_image_url: z.string().trim().min(1).max(600).optional(),
  price_cents: z.number().int().min(0).max(500_000).optional(),
  published: z.boolean().optional(),
  outcomes: z.array(z.string().trim().min(1)).optional(),
  equipment: z.array(z.string().trim().min(1)).optional(),
});

async function authorizeProgramOwner(programId: string) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const [program] = await db
    .select()
    .from(programs)
    .where(eq(programs.id, programId))
    .limit(1);

  if (!program) {
    return { error: NextResponse.json({ error: "Program not found" }, { status: 404 }) };
  }

  const [profile] = await db
    .select({ role: profiles.role, email: profiles.email })
    .from(profiles)
    .where(eq(profiles.id, session.user.id))
    .limit(1);

  const isAdmin = isAdminAccount({
    email: session.user.email,
    role: profile?.role,
  });

  if (program.trainer_id !== session.user.id && !isAdmin) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { program, userId: session.user.id, isAdmin };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const authz = await authorizeProgramOwner(id);
  if ("error" in authz) return authz.error;

  const programLessons = await db
    .select()
    .from(lessons)
    .where(eq(lessons.program_id, authz.program.id))
    .orderBy(asc(lessons.position));

  return NextResponse.json({
    program: { ...authz.program, lessons: programLessons },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const authz = await authorizeProgramOwner(id);
  if ("error" in authz) return authz.error;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchProgramSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid program updates" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(programs)
    .set(parsed.data)
    .where(eq(programs.id, authz.program.id))
    .returning({
      id: programs.id,
      slug: programs.slug,
      title: programs.title,
      published: programs.published,
      txid: sql<string>`pg_current_xact_id()::text`,
    });

  return NextResponse.json({ program: updated, txid: updated.txid });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const authz = await authorizeProgramOwner(id);
  if ("error" in authz) return authz.error;

  await db.delete(programs).where(eq(programs.id, authz.program.id));
  return NextResponse.json({ deleted: true, id: authz.program.id });
}
