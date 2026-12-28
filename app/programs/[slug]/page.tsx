import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { ProgramWorkspace } from "@/components/programs/program-workspace";
import {
  CLIENT_ENROLLMENTS,
  PROGRAMS,
  getProgramBySlug,
  getTrainerById,
} from "@/lib/mock-data";

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ slug: p.slug }));
}

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const program = getProgramBySlug(slug) ?? null;
  const trainer = program ? getTrainerById(program.trainer_id) ?? null : null;
  const enrollment = program
    ? CLIENT_ENROLLMENTS.find((e) => e.program_id === program.id)
    : undefined;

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
            <div className="h-[520px] w-full animate-pulse rounded-[28px] bg-white/70 dark:bg-[#171B22]" />
          }
        >
          <ProgramWorkspace
            slug={slug}
            initialProgram={program}
            initialTrainer={trainer}
            initialEnrolled={Boolean(enrollment)}
            initialCompletedIds={enrollment?.completed_lesson_ids ?? []}
          />
        </Suspense>
      </div>
    </div>
  );
}
