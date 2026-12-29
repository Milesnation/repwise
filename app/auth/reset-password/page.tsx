"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, extractAuthErrorMessage } from "@/lib/auth/client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const urlError = searchParams.get("error");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlError ? "This reset link is invalid or has expired." : null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!token) {
      setErrorMessage(
        "Missing reset token. Please request a new password reset link."
      );
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.resetPassword({
        newPassword,
        token,
      });

      if (result?.error) {
        const msg = extractAuthErrorMessage(
          result.error,
          "Could not reset password. The link may have expired."
        );
        setErrorMessage(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }

      setCompleted(true);
      toast.success("Password updated! You can now sign in.");
    } catch (err) {
      const msg = extractAuthErrorMessage(
        err,
        "Could not reset password. Please request a fresh link."
      );
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="glass-band w-full rounded-[32px] p-7 sm:p-9 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
          Choose a{" "}
          <span className="text-[#4A7A07] dark:text-[#B8F227]">
            New Password
          </span>
        </h1>
        <p className="text-sm text-[#4A515D] dark:text-[#A6AFBE]">
          Set a strong password of at least 8 characters.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {completed ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Password updated
            </div>
            <p className="text-xs">
              Your Repwise password has been changed successfully.
            </p>
          </div>
          <Link href="/auth/sign-in" className="block">
            <Button variant="obsidian" size="lg" className="w-full">
              Continue to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reset-password"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              New Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <Input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                disabled={isSubmitting}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5B6370] hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reset-confirm"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <Input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                disabled={isSubmitting}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="pl-10"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="obsidian"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Updating password...
              </>
            ) : (
              "Update Password"
            )}
          </Button>
        </form>
      )}

      <div className="border-t border-black/8 pt-4 dark:border-white/10">
        <Link
          href="/auth/sign-in"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A515D] hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
      <Suspense
        fallback={
          <div className="h-[380px] w-full animate-pulse rounded-[32px] bg-black/5 dark:bg-white/5" />
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
