import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { lessons, profiles, programs } from "@/lib/db/schema";

const createLessonSchema = z.object({
  title: z.string().trim().min(2, "Lesson title is required").max(140),
  description: z.string().trim().max(1000).optional().default(""),
  video_url: z
    .string()
    .trim()
    .refine(
      (v) => v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/api/storage/asset/"),
      "Please upload a valid lesson video first"
    ),
  poster_url: z.string().trim().max(600).optional().default(""),
  imagekit_file_id: z.string().trim().max(200).optional().nullable(),
  duration_seconds: z.number().int().min(0).max(36_000).optional().default(0),
  is_preview: z.boolean().optional().default(false),
});

const reorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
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
    .select({ role: profiles.role })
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

  return { program };
}

export async function POST(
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

  const parsed = createLessonSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid lesson payload" },
      { status: 400 }
    );
  }

  const existing = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(eq(lessons.program_id, authz.program.id));

  const [created] = await db
    .insert(lessons)
    .values({
      program_id: authz.program.id,
      title: parsed.data.title,
      description: parsed.data.description,
      video_url: parsed.data.video_url,
      poster_url: parsed.data.poster_url || authz.program.cover_image_url,
      imagekit_file_id: parsed.data.imagekit_file_id ?? null,
      duration_seconds: parsed.data.duration_seconds,
      position: existing.length + 1,
      is_preview: parsed.data.is_preview,
    })
    .returning();

  return NextResponse.json({ lesson: created }, { status: 201 });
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

  const parsed = reorderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "orderedIds required" }, { status: 400 });
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < parsed.data.orderedIds.length; i += 1) {
      await tx
        .update(lessons)
        .set({ position: i + 1 })
        .where(
          and(
            eq(lessons.id, parsed.data.orderedIds[i]),
            eq(lessons.program_id, authz.program.id)
          )
        );
    }
  });

  const updatedLessons = await db
    .select()
    .from(lessons)
    .where(eq(lessons.program_id, authz.program.id))
    .orderBy(asc(lessons.position));

  return NextResponse.json({ lessons: updatedLessons });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const authz = await authorizeProgramOwner(id);
  if ("error" in authz) return authz.error;

  const { searchParams } = new URL(request.url);
  const lessonId = searchParams.get("lessonId");
  if (!lessonId) {
    return NextResponse.json(
      { error: "lessonId query param is required" },
      { status: 400 }
    );
  }

  await db
    .delete(lessons)
    .where(
      and(eq(lessons.id, lessonId), eq(lessons.program_id, authz.program.id))
    );

  // Re-normalize positions 1..N
  const remaining = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(eq(lessons.program_id, authz.program.id))
    .orderBy(asc(lessons.position));

  for (let i = 0; i < remaining.length; i += 1) {
    await db
      .update(lessons)
      .set({ position: i + 1 })
      .where(eq(lessons.id, remaining[i].id));
  }

  return NextResponse.json({ deleted: true, lessonId });
}
