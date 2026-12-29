import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12">
          <div className="h-[520px] w-full max-w-md animate-pulse rounded-[32px] bg-black/5 dark:bg-white/5" />
        </div>
      }
    >
      <AuthShell mode="sign-in" />
    </Suspense>
  );
}
