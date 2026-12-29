import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAccount } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/server";

async function DashboardRoleRouter(): Promise<React.ReactNode> {
  await connection();
  const current = await getCurrentProfile();

  if (!current) {
    redirect("/auth/sign-in");
  }

  if (!current.profile) {
    redirect("/onboarding");
  }

  if (
    isAdminAccount({
      email: current.user.email,
      role: current.profile.role,
    })
  ) {
    redirect("/dashboard/admin");
  }

  if (current.profile.role === "trainer") {
    redirect("/dashboard/trainer");
  }

  redirect("/dashboard/client");
}

export default function DashboardIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16">
          <div className="h-10 w-48 animate-pulse rounded-full bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <DashboardRoleRouter />
    </Suspense>
  );
}
