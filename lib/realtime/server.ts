import "server-only";
import { createRealtime } from "@neon/realtime/server";
import { drizzleAdapter } from "@neon/realtime-drizzle";

function resolveDatabaseName(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return "neondb";
  try {
    const parsed = new URL(raw);
    const name = parsed.pathname.replace(/^\//, "");
    return name || "neondb";
  } catch {
    return "neondb";
  }
}

export function isRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEON_REALTIME_URL?.trim() &&
      process.env.NEON_REALTIME_SECRET?.trim()
  );
}

function makeRealtime(secret: string) {
  return createRealtime({
    secret,
    db: resolveDatabaseName(),
    adapter: drizzleAdapter(),
    debugMode: process.env.NODE_ENV !== "production",
  });
}

type RepwiseRealtime = ReturnType<typeof makeRealtime>;

let cachedRealtime: RepwiseRealtime | null = null;

export function getRealtime(): RepwiseRealtime {
  if (cachedRealtime) return cachedRealtime;
  const secret = process.env.NEON_REALTIME_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "NEON_REALTIME_SECRET is not set. Run `neon deploy` or `neon env pull`."
    );
  }
  cachedRealtime = makeRealtime(secret);
  return cachedRealtime;
}
