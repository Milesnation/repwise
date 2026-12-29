import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, isDatabaseConfigured } from "@/lib/db";
import { profiles, type ProfileRow } from "@/lib/db/schema";

const PLACEHOLDER_AUTH_URL = "https://placeholder.neonauth.invalid/neondb/auth";

export function isNeonAuthConfigured(): boolean {
  const url = process.env.NEON_AUTH_BASE_URL?.trim();
  return Boolean(
    url &&
      url.startsWith("https://") &&
      !url.includes("YOUR_") &&
      url !== PLACEHOLDER_AUTH_URL
  );
}

const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
if (!cookieSecret || cookieSecret.length < 32) {
  throw new Error(
    "NEON_AUTH_COOKIE_SECRET must be set in .env and be at least 32 characters long (generate with `openssl rand -base64 32`)."
  );
}

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL?.trim() || PLACEHOLDER_AUTH_URL,
  cookies: {
    secret: cookieSecret,
  },
});

export interface AuthSessionResult {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    emailVerified?: boolean;
  };
  session: {
    id: string;
    userId: string;
    expiresAt: Date | string;
  };
}

export async function getCurrentSession(): Promise<AuthSessionResult | null> {
  if (!isNeonAuthConfigured()) {
    return null;
  }

  try {
    const { data, error } = await auth.getSession();
    if (error || !data?.user || !data?.session) {
      return null;
    }
    return {
      user: data.user,
      session: data.session,
    };
  } catch {
    return null;
  }
}

export async function getCurrentProfile(): Promise<{
  user: AuthSessionResult["user"];
  profile: ProfileRow | null;
} | null> {
  const current = await getCurrentSession();
  if (!current) {
    return null;
  }

  if (!isDatabaseConfigured()) {
    return { user: current.user, profile: null };
  }

  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, current.user.id))
    .limit(1);

  return {
    user: current.user,
    profile: rows[0] ?? null,
  };
}

export async function requireSession(): Promise<AuthSessionResult> {
  const current = await getCurrentSession();
  if (!current) {
    redirect("/auth/sign-in");
  }
  return current;
}

export async function requireProfile(): Promise<{
  user: AuthSessionResult["user"];
  profile: ProfileRow;
}> {
  const current = await getCurrentProfile();
  if (!current) {
    redirect("/auth/sign-in");
  }
  if (!current.profile) {
    redirect("/onboarding");
  }
  return {
    user: current.user,
    profile: current.profile,
  };
}
