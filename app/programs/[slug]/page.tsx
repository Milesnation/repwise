import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { ProgramWorkspace } from "@/components/programs/program-workspace";
import { isAdminAccount } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  enrollments,
  lesson_progress,
  lessons,
  profiles,
  programs,
} from "@/lib/db/schema";

async function ProgramDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;

  const [programRow] = await db
    .select()
    .from(programs)
    .where(eq(programs.slug, slug))
    .limit(1);

  if (!programRow) {
    notFound();
  }

  const [lessonRows, trainerRows, current] = await Promise.all([
    db
      .select()
      .from(lessons)
      .where(eq(lessons.program_id, programRow.id))
      .orderBy(asc(lessons.position)),
    db
      .select()
      .from(profiles)
      .where(eq(profiles.id, programRow.trainer_id))
      .limit(1),
    getCurrentProfile(),
  ]);

  const trainer = trainerRows[0];
  if (!trainer) {
    notFound();
  }

  const isOwnerTrainer = current?.user.id === programRow.trainer_id;
  const isAdmin = current
    ? isAdminAccount({
        email: current.user.email,
        role: current.profile?.role,
      })
    : false;

  if (!programRow.published && !isOwnerTrainer && !isAdmin) {
    notFound();
  }

  let hasAccess = isOwnerTrainer || isAdmin;
  let completedIds: string[] = [];

  if (current) {
    const [enrollmentRows, progressRows] = await Promise.all([
      db
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.client_id, current.user.id),
            eq(enrollments.program_id, programRow.id)
          )
        )
        .limit(1),
      db
        .select({ lesson_id: lesson_progress.lesson_id })
        .from(lesson_progress)
        .where(
          and(
            eq(lesson_progress.client_id, current.user.id),
            eq(lesson_progress.program_id, programRow.id),
            eq(lesson_progress.completed, true)
          )
        ),
    ]);

    if (enrollmentRows.length > 0) {
      hasAccess = true;
    }
    completedIds = progressRows.map((p) => p.lesson_id);
  }

  return (
    <ProgramWorkspace
      program={{
        id: programRow.id,
        trainer_id: programRow.trainer_id,
        slug: programRow.slug,
        title: programRow.title,
        short_tagline: programRow.short_tagline,
        description: programRow.description,
        category: programRow.category,
        level: programRow.level,
        cover_image_url: programRow.cover_image_url,
        price_cents: programRow.price_cents,
        published: programRow.published,
        outcomes: programRow.outcomes ?? [],
        equipment: programRow.equipment ?? [],
        created_at: programRow.created_at.toISOString(),
        lessons: lessonRows.map((l) => ({
          id: l.id,
          program_id: l.program_id,
          title: l.title,
          description: l.description,
          video_url: hasAccess || l.is_preview ? l.video_url : "",
          poster_url: l.poster_url || programRow.cover_image_url,
          duration_seconds: l.duration_seconds,
          position: l.position,
          is_preview: l.is_preview,
        })),
      }}
      trainer={{
        id: trainer.id,
        role: trainer.role,
        display_name: trainer.display_name,
        email: trainer.email,
        avatar_url: trainer.avatar_url,
        headline: trainer.headline,
        specialty: trainer.specialty,
        bio: trainer.bio,
        session_rate_cents: trainer.session_rate_cents,
        location: trainer.location,
        credentials: trainer.credentials ?? [],
        response_time: trainer.response_time,
      }}
      isEnrolled={hasAccess}
      isOwnerTrainer={isOwnerTrainer}
      initialCompletedIds={completedIds}
    />
  );
}

export default function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/#programs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525866] transition-colors hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workout Programs
      </Link>

      <div className="mt-5">
        <Suspense
          fallback={
            <div className="h-[520px] w-full animate-pulse rounded-[28px] bg-black/5 dark:bg-white/5" />
          }
        >
          <ProgramDetailLoader params={params} />
        </Suspense>
      </div>
    </div>
  );
}
