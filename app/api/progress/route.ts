import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { isAdminAccount } from "@/lib/auth/admin";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { enrollments, lesson_progress, profiles, programs } from "@/lib/db/schema";

const progressSchema = z.object({
  lessonId: z.string().uuid(),
  programId: z.string().uuid(),
  completed: z.boolean(),
});

export async function POST(request: Request) {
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

  const parsed = progressSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid progress payload" },
      { status: 400 }
    );
  }

  const { lessonId, programId, completed } = parsed.data;

  const [programRow, enrollmentRow, profileRow] = await Promise.all([
    db
      .select({ trainer_id: programs.trainer_id })
      .from(programs)
      .where(eq(programs.id, programId))
      .limit(1),
    db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(
        and(
          eq(enrollments.client_id, session.user.id),
          eq(enrollments.program_id, programId)
        )
      )
      .limit(1),
    db
      .select({ role: profiles.role })
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
  ]);

  const isAdmin = isAdminAccount({
    email: session.user.email,
    role: profileRow[0]?.role,
  });
  const isOwnerTrainer = programRow[0]?.trainer_id === session.user.id;
  const isEnrolled = enrollmentRow.length > 0;

  if (!isEnrolled && !isOwnerTrainer && !isAdmin) {
    return NextResponse.json(
      { error: "Enroll in this program to save lesson progress." },
      { status: 403 }
    );
  }

  const existing = await db
    .select({ id: lesson_progress.id })
    .from(lesson_progress)
    .where(
      and(
        eq(lesson_progress.client_id, session.user.id),
        eq(lesson_progress.lesson_id, lessonId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(lesson_progress)
      .set({
        completed,
        completed_at: completed ? new Date() : null,
      })
      .where(eq(lesson_progress.id, existing[0].id));
  } else {
    await db.insert(lesson_progress).values({
      client_id: session.user.id,
      lesson_id: lessonId,
      program_id: programId,
      completed,
      completed_at: completed ? new Date() : null,
    });
  }

  return NextResponse.json({ lessonId, completed });
}
