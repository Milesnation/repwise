import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ProgramEditor } from "@/components/trainer/program-editor";
import { isAdminAccount } from "@/lib/auth/admin";
import { requireProfile } from "@/lib/auth/server";

async function NewProgramGate() {
  await connection();
  const { user, profile } = await requireProfile();

  const canCreate =
    profile.role === "trainer" ||
    isAdminAccount({ email: user.email, role: profile.role });

  if (!canCreate) {
    redirect("/dashboard/client");
  }

  return <ProgramEditor />;
}

export default function NewProgramPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 py-10">
          <div className="h-96 animate-pulse rounded-[30px] bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <NewProgramGate />
    </Suspense>
  );
}
