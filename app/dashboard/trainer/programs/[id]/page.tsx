import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { ProgramEditor } from "@/components/trainer/program-editor";
import { isAdminAccount } from "@/lib/auth/admin";
import { requireProfile } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { lessons, programs } from "@/lib/db/schema";
import type { ProgramCategory, ProgramLevel, ProgramWithLessons } from "@/lib/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditProgramServer({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { user, profile } = await requireProfile();

  if (!UUID_RE.test(id)) {
    notFound();
  }

  const [programRow] = await db
    .select()
    .from(programs)
    .where(eq(programs.id, id))
    .limit(1);

  if (!programRow) {
    notFound();
  }

  const isAdmin = isAdminAccount({
    email: user.email,
    role: profile.role,
  });

  if (programRow.trainer_id !== profile.id && !isAdmin) {
    redirect("/dashboard/trainer");
  }

  const lessonRows = await db
    .select()
    .from(lessons)
    .where(eq(lessons.program_id, programRow.id))
    .orderBy(asc(lessons.position));

  const program: ProgramWithLessons = {
    id: programRow.id,
    trainer_id: programRow.trainer_id,
    slug: programRow.slug,
    title: programRow.title,
    short_tagline: programRow.short_tagline,
    description: programRow.description,
    category: programRow.category as ProgramCategory,
    level: programRow.level as ProgramLevel,
    cover_image_url: programRow.cover_image_url,
    price_cents: programRow.price_cents,
    published: programRow.published,
    outcomes: programRow.outcomes,
    equipment: programRow.equipment,
    created_at: programRow.created_at.toISOString(),
    lessons: lessonRows.map((l) => ({
      id: l.id,
      program_id: l.program_id,
      title: l.title,
      description: l.description,
      video_url: l.video_url,
      poster_url: l.poster_url || programRow.cover_image_url,
      imagekit_file_id: l.imagekit_file_id,
      duration_seconds: l.duration_seconds,
      position: l.position,
      is_preview: l.is_preview,
    })),
  };

  return <ProgramEditor program={program} />;
}

export default function EditProgramPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-[30px] bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <EditProgramServer params={params} />
    </Suspense>
  );
}
