import { neon } from "@neon/ai-sdk-provider";
import { attachDatabasePool } from "@neon/functions";
import { generateText } from "ai";
import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { Pool } from "pg";

const rawDatabaseUrl = process.env.DATABASE_URL ?? "";
const pool = new Pool({
  connectionString: rawDatabaseUrl.replace(
    "sslmode=require",
    "sslmode=verify-full"
  ),
  max: 5,
});
attachDatabasePool(pool);

const authBaseUrl = process.env.NEON_AUTH_BASE_URL ?? "";
const jwksUrl = process.env.NEON_AUTH_JWKS_URL ?? "";
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;
const authIssuer = authBaseUrl ? new URL(authBaseUrl).origin : "";

const ALLOWED_ORIGINS = new Set(
  [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    process.env.NEXT_PUBLIC_APP_URL ?? "",
  ].filter(Boolean)
);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "http://localhost:3000";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    Vary: "Origin",
  };
}

async function verifyBearerUser(
  request: Request
): Promise<{ userId: string } | null> {
  if (!jwks || !authIssuer) return null;
  const header = request.headers.get("authorization");
  if (!header || !header.toLowerCase().startsWith("bearer ")) {
    return null;
  }
  const token = header.slice(7).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: authIssuer });
    if (typeof payload.sub !== "string" || !payload.sub) {
      return null;
    }
    return { userId: payload.sub };
  } catch {
    return null;
  }
}

interface GatewayModelEntry {
  id: string;
  enabled?: boolean;
  expiration_date?: string | null;
  unavailable_reason?: string;
  recovery_url?: string;
  features?: {
    chat?: boolean;
    responses?: boolean;
  };
}

async function pickGatewayModel(): Promise<
  | { ok: true; modelId: string }
  | { ok: false; reason: string; recoveryUrl?: string }
> {
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!baseUrl || !token) {
    return { ok: false, reason: "NEON_AI_GATEWAY_* not configured on branch." };
  }

  const res = await fetch(`${baseUrl}/v1/models`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    return {
      ok: false,
      reason: `AI Gateway /v1/models returned HTTP ${res.status}`,
    };
  }

  const payload = (await res.json()) as { data?: GatewayModelEntry[] };
  const models = payload.data ?? [];

  const preferred = models.find(
    (m) =>
      m.enabled &&
      !m.expiration_date &&
      (m.features?.chat || m.features?.responses) &&
      (m.id.includes("mini") ||
        m.id.includes("haiku") ||
        m.id.includes("flash") ||
        m.id.includes("gpt-4o"))
  );
  const fallback = models.find(
    (m) =>
      m.enabled &&
      !m.expiration_date &&
      (m.features?.chat || m.features?.responses)
  );
  const chosen = preferred ?? fallback;

  if (!chosen) {
    const firstDisabled = models.find((m) => m.unavailable_reason);
    return {
      ok: false,
      reason:
        firstDisabled?.unavailable_reason ??
        "No enabled chat models available on this Neon AI Gateway branch.",
      recoveryUrl: firstDisabled?.recovery_url,
    };
  }

  return { ok: true, modelId: chosen.id };
}

const app = new Hono();

app.options("*", (c) => {
  return new Response(null, { status: 204, headers: corsHeaders(c.req.raw) });
});

app.get("/health", async (c) => {
  const headers = corsHeaders(c.req.raw);
  try {
    const { rows } = await pool.query<{
      db: string;
      server_time: string;
    }>("SELECT current_database() AS db, now()::text AS server_time");

    return c.json(
      {
        ok: true,
        service: "repwise-coach",
        branch: process.env.NEON_BRANCH ?? "unknown",
        branchId: process.env.NEON_BRANCH_ID ?? "unknown",
        database: rows[0]?.db ?? "unknown",
        serverTime: rows[0]?.server_time ?? null,
      },
      200,
      headers
    );
  } catch (err) {
    return c.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Database check failed",
      },
      500,
      headers
    );
  }
});

app.get("/api/me", async (c) => {
  const headers = corsHeaders(c.req.raw);
  const caller = await verifyBearerUser(c.req.raw);
  if (!caller) {
    return c.json({ error: "Unauthorized" }, 401, headers);
  }

  const { rows } = await pool.query(
    "SELECT id, role, display_name, email, specialty, session_rate_cents FROM profiles WHERE id = $1 LIMIT 1",
    [caller.userId]
  );

  return c.json(
    {
      userId: caller.userId,
      profile: rows[0] ?? null,
    },
    200,
    headers
  );
});

app.post("/api/coach", async (c) => {
  const headers = corsHeaders(c.req.raw);
  const caller = await verifyBearerUser(c.req.raw);
  if (!caller) {
    return c.json({ error: "Unauthorized" }, 401, headers);
  }

  let body: { goal?: string } = {};
  try {
    body = (await c.req.json()) as { goal?: string };
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400, headers);
  }

  const goal = (body.goal ?? "").trim();
  if (goal.length < 3 || goal.length > 500) {
    return c.json(
      { error: "Please provide a training goal (3-500 characters)." },
      400,
      headers
    );
  }

  const [{ rows: profileRows }, { rows: programRows }] = await Promise.all([
    pool.query<{ display_name: string; role: string }>(
      "SELECT display_name, role FROM profiles WHERE id = $1 LIMIT 1",
      [caller.userId]
    ),
    pool.query<{
      title: string;
      slug: string;
      category: string;
      level: string;
      price_cents: number;
    }>(
      "SELECT title, slug, category, level, price_cents FROM programs WHERE published = true ORDER BY created_at DESC LIMIT 8"
    ),
  ]);

  const modelCheck = await pickGatewayModel();
  if (!modelCheck.ok) {
    return c.json(
      {
        error: modelCheck.reason,
        recoveryUrl: modelCheck.recoveryUrl ?? null,
      },
      503,
      headers
    );
  }

  const catalogText = programRows
    .map(
      (p) =>
        `- ${p.title} (${p.category}, ${p.level}, $${(p.price_cents / 100).toFixed(0)}, slug: ${p.slug})`
    )
    .join("\n");

  const athleteName = profileRows[0]?.display_name ?? "Athlete";

  const { text } = await generateText({
    model: neon(modelCheck.modelId),
    system:
      "You are the Repwise AI Strength & Conditioning Assistant. Give concise, practical, encouraging training recommendations (3-4 bullet points max) and recommend the single best matching program from the provided catalog.",
    prompt: `Athlete: ${athleteName}\nGoal: ${goal}\n\nAvailable Repwise Programs:\n${catalogText || "No published programs yet."}`,
  });

  return c.json(
    {
      model: modelCheck.modelId,
      userId: caller.userId,
      recommendation: text,
      catalogCount: programRows.length,
    },
    200,
    headers
  );
});

export default app;
