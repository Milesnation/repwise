"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, extractAuthErrorMessage } from "@/lib/auth/client";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
}

function getSafeRedirect(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

export function AuthShell({ mode }: AuthFormProps) {
  const searchParams = useSearchParams();
  const isSignUp = mode === "sign-up";

  const redirectTo = getSafeRedirect(
    searchParams.get("redirectTo") ?? searchParams.get("callbackURL"),
    isSignUp ? "/onboarding" : "/dashboard"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isSignUp && trimmedName.length < 2) {
      setErrorMessage("Please enter your full name (at least 2 characters).");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const result = await authClient.signUp.email({
          name: trimmedName,
          email: trimmedEmail,
          password,
        });

        if (result?.error) {
          const msg = extractAuthErrorMessage(
            result.error,
            "Unable to create your account. Please check your details."
          );
          setErrorMessage(msg);
          toast.error(msg);
          setIsSubmitting(false);
          return;
        }

        toast.success("Account created! Let's set up your Repwise profile.");
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Intentional full reload on auth transition for Neon Realtime state reset
        window.location.assign("/onboarding");
        return;
      }

      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      });

      if (result?.error) {
        const msg = extractAuthErrorMessage(
          result.error,
          "Invalid email or password."
        );
        setErrorMessage(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }

      toast.success("Welcome back to Repwise!");
      window.location.assign(redirectTo);
    } catch (err) {
      const msg = extractAuthErrorMessage(
        err,
        isSignUp
          ? "Unable to create your account right now."
          : "Invalid email or password."
      );
      setErrorMessage(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  }

  async function handleGoogle() {
    setErrorMessage(null);
    setIsGoogleLoading(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: redirectTo,
      });

      if (result?.error) {
        const msg = extractAuthErrorMessage(
          result.error,
          "Google sign-in could not be started."
        );
        setErrorMessage(msg);
        toast.error(msg);
        setIsGoogleLoading(false);
      }
    } catch (err) {
      const msg = extractAuthErrorMessage(
        err,
        "Google sign-in failed. Verify Neon Auth is configured."
      );
      setErrorMessage(msg);
      toast.error(msg);
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 lg:py-12">
      <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="glass-band flex flex-col justify-center rounded-[32px] p-7 sm:p-10 lg:col-span-6">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
                {isSignUp ? (
                  <>
                    Create Your{" "}
                    <span className="text-[#4A7A07] dark:text-[#B8F227]">
                      Repwise Account
                    </span>
                  </>
                ) : (
                  <>
                    Sign In to{" "}
                    <span className="text-[#4A7A07] dark:text-[#B8F227]">
                      Repwise
                    </span>
                  </>
                )}
              </h1>
              <p className="text-sm text-[#4A515D] dark:text-[#A6AFBE]">
                {isSignUp
                  ? "Pick Client or Trainer in the next step."
                  : "Continue your lessons, chats, and 1-on-1 sessions."}
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={isBusy}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-black/10 bg-white text-sm font-semibold text-[#111315] shadow-xs transition-all hover:border-black/20 hover:bg-[#FAFAFA] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
            >
              {isGoogleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              )}
              {isGoogleLoading
                ? "Connecting to Google..."
                : "Continue with Google"}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-black/8 dark:border-white/10" />
              <span className="px-3 text-xs font-medium text-[#5B6370] dark:text-[#8C95A6]">
                or with email
              </span>
              <div className="flex-1 border-t border-black/8 dark:border-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
                    <Input
                      id="auth-name"
                      autoComplete="name"
                      required
                      disabled={isBusy}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Ellis"
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    disabled={isBusy}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
                  >
                    Password
                  </label>
                  {!isSignUp && (
                    <Link
                      href="/auth/forgot-password"
                      className="text-xs font-semibold text-[#4A7A07] hover:underline dark:text-[#B8F227]"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    required
                    minLength={8}
                    disabled={isBusy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="pl-10 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5B6370] transition-colors hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="obsidian"
                size="lg"
                disabled={isBusy}
                className="w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    {isSignUp ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    {isSignUp ? "Create Account" : "Sign In"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>

            <div className="flex items-center justify-between border-t border-black/8 pt-4 text-xs text-[#525866] dark:border-white/10 dark:text-[#A1AAB8]">
              <span>
                {isSignUp ? "Already have an account?" : "New to Repwise?"}{" "}
                <Link
                  href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
                  className="font-bold text-[#111315] underline decoration-[#B8F227] decoration-2 underline-offset-4 hover:text-[#4A7A07] dark:text-white dark:hover:text-[#B8F227]"
                >
                  {isSignUp ? "Sign In" : "Create Account"}
                </Link>
              </span>
              <Link
                href="/"
                className="font-semibold text-[#4A7A07] hover:underline dark:text-[#B8F227]"
              >
                Explore Programs →
              </Link>
            </div>
          </div>
        </div>

        <div className="relative hidden overflow-hidden rounded-[32px] border border-white bg-[#EAECEF] shadow-[0_24px_60px_-20px_rgba(17,19,21,0.14)] lg:col-span-6 lg:block dark:border-white/10 dark:bg-[#171B22]">
          <Image
            src={
              isSignUp
                ? "/images/program-strength.jpg"
                : "/images/hero-athlete.jpg"
            }
            alt="Repwise coaching studio"
            fill
            priority
            sizes="560px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111315]/75 via-[#111315]/10 to-transparent" />

          <div className="glass-chip absolute inset-x-6 bottom-6 rounded-[24px] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4A7A07] dark:text-[#B8F227]">
              Repwise Coaching
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-tight text-[#111315] dark:text-white">
              One workspace for programs, direct chat, and live 1-on-1 calls.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#525866] dark:text-[#A1AAB8]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                HD Lessons
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                Coach Chat
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                1-on-1 Rooms
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
