import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type RepwiseDb = NodePgDatabase<typeof schema>;

declare global {
  var __repwisePgPool: Pool | undefined;
  var __repwiseDb: RepwiseDb | undefined;
}

function normalizeConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.get("sslmode") === "require") {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes("YOUR_") && url.startsWith("postgres"));
}

function createPool(): Pool {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl || !rawUrl.startsWith("postgres")) {
    throw new Error(
      "DATABASE_URL is not configured. Add your pooled Neon Postgres connection string to .env."
    );
  }

  const pool = new Pool({
    connectionString: normalizeConnectionString(rawUrl),
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });

  pool.on("error", (err) => {
    console.error("[repwise/db] Unexpected idle client error:", err.message);
  });

  attachDatabasePool(pool);
  return pool;
}

export function getDb(): RepwiseDb {
  if (globalThis.__repwiseDb) {
    return globalThis.__repwiseDb;
  }
  const pool = globalThis.__repwisePgPool ?? createPool();
  globalThis.__repwisePgPool = pool;
  globalThis.__repwiseDb = drizzle(pool, { schema });
  return globalThis.__repwiseDb;
}

export const db = new Proxy({} as RepwiseDb, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
