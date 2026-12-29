import { NextResponse } from "next/server";
import { publishedProgramsQuery } from "@/lib/realtime/queries";
import { getRealtime, isRealtimeConfigured } from "@/lib/realtime/server";

export async function POST() {
  if (!isRealtimeConfigured()) {
    return NextResponse.json(
      { error: "Neon Realtime is not configured." },
      { status: 503 }
    );
  }

  const sealedQuery = await getRealtime().seal({
    query: publishedProgramsQuery(),
  });

  return NextResponse.json(sealedQuery, {
    headers: { "Cache-Control": "no-store" },
  });
}
