import { NextResponse, connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { getCoachFunctionUrl } from "@/lib/functions/client";

export async function GET() {
  await connection();

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = getCoachFunctionUrl();
  try {
    const res = await fetch(`${url}/health`, { cache: "no-store" });
    const health = await res.json().catch(() => null);
    return NextResponse.json(
      { url, ok: res.ok, health },
      { status: res.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        url,
        ok: false,
        error:
          err instanceof Error ? err.message : "Failed to reach Neon Function",
      },
      { status: 502 }
    );
  }
}
