import { NextResponse, connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { isAiGatewayConfigured, listGatewayModels } from "@/lib/ai";

export async function GET() {
  await connection();

  if (!isAiGatewayConfigured()) {
    return NextResponse.json(
      { error: "Neon AI Gateway is not configured." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await listGatewayModels();
    return NextResponse.json(
      {
        totalModels: result.models.length,
        enabledCount: result.enabledModels.length,
        enabledModelIds: result.enabledModels.slice(0, 10).map((m) => m.id),
        unavailableReason: result.unavailableReason,
        recoveryUrl: result.recoveryUrl,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to query AI Gateway",
      },
      { status: 502 }
    );
  }
}
