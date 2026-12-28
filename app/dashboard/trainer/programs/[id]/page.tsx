import { ProgramEditor } from "@/components/trainer/program-editor";
import { PROGRAMS, getProgramById } from "@/lib/mock-data";

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ id: p.id }));
}

export default async function EditProgramPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const program = getProgramById(id) ?? null;

  return <ProgramEditor programId={id} program={program ?? undefined} />;
}
