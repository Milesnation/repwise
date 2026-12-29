import "server-only";
import { neon } from "@neon/ai-sdk-provider";
import { generateText } from "ai";

export interface GatewayModelInfo {
  id: string;
  owned_by?: string;
  enabled?: boolean;
  expiration_date?: string | null;
  unavailable_reason?: string;
  recovery_url?: string;
  features?: {
    chat?: boolean;
    responses?: boolean;
    tool_call?: boolean;
    embeddings?: boolean;
  };
}

export function isAiGatewayConfigured(): boolean {
  return Boolean(
    process.env.NEON_AI_GATEWAY_BASE_URL?.trim() &&
      process.env.NEON_AI_GATEWAY_TOKEN?.trim()
  );
}

export async function listGatewayModels(): Promise<{
  models: GatewayModelInfo[];
  enabledModels: GatewayModelInfo[];
  unavailableReason: string | null;
  recoveryUrl: string | null;
}> {
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL?.trim();
  const token = process.env.NEON_AI_GATEWAY_TOKEN?.trim();

  if (!baseUrl || !token) {
    throw new Error(
      "NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN are not configured."
    );
  }

  const res = await fetch(`${baseUrl}/v1/models`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Neon AI Gateway /v1/models failed with HTTP ${res.status}`);
  }

  const payload = (await res.json()) as { data?: GatewayModelInfo[] };
  const models = payload.data ?? [];
  const enabledModels = models.filter(
    (m) => m.enabled && !m.expiration_date && (m.features?.chat || m.features?.responses)
  );
  const firstDisabled = models.find((m) => m.unavailable_reason);

  return {
    models,
    enabledModels,
    unavailableReason: firstDisabled?.unavailable_reason ?? null,
    recoveryUrl: firstDisabled?.recovery_url ?? null,
  };
}

export async function generateCoachingAdvice(options: {
  athleteName: string;
  goal: string;
  programsCatalog: Array<{
    title: string;
    slug: string;
    category: string;
    level: string;
    price_cents: number;
  }>;
}): Promise<
  | { ok: true; modelId: string; recommendation: string }
  | { ok: false; status: number; error: string; recoveryUrl: string | null }
> {
  const discovery = await listGatewayModels();
  const preferred = discovery.enabledModels.find(
    (m) =>
      m.id.includes("mini") ||
      m.id.includes("haiku") ||
      m.id.includes("flash") ||
      m.id.includes("gpt-4o")
  );
  const chosen = preferred ?? discovery.enabledModels[0];

  if (!chosen) {
    return {
      ok: false,
      status: 503,
      error:
        discovery.unavailableReason ??
        "No enabled chat models available on Neon AI Gateway yet.",
      recoveryUrl: discovery.recoveryUrl,
    };
  }

  const catalogLines = options.programsCatalog
    .map(
      (p) =>
        `- ${p.title} (${p.category}, ${p.level}, $${(p.price_cents / 100).toFixed(0)}, slug: ${p.slug})`
    )
    .join("\n");

  const { text } = await generateText({
    model: neon(chosen.id),
    system:
      "You are the Repwise AI Coaching Assistant. Provide a concise, motivating 3-point training plan and recommend the single best program from the provided catalog.",
    prompt: `Athlete: ${options.athleteName}\nTraining Goal: ${options.goal}\n\nAvailable Repwise Programs:\n${catalogLines || "None yet."}`,
  });

  return {
    ok: true,
    modelId: chosen.id,
    recommendation: text,
  };
}
