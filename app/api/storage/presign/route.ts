import { NextResponse, connection } from "next/server";
import { auth } from "@/lib/auth/server";
import { getSignedAssetUrl, isObjectStorageConfigured } from "@/lib/storage";

export async function GET(request: Request) {
  await connection();

  if (!isObjectStorageConfigured()) {
    return NextResponse.json(
      { error: "Neon Object Storage is not configured." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key")?.trim();
  if (!key || key.includes("..")) {
    return NextResponse.json({ error: "Invalid object key." }, { status: 400 });
  }

  // Enforce per-user prefix ownership: <folder>/<userId>/<file>
  const parts = key.split("/");
  if (parts.length < 3 || parts[1] !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = await getSignedAssetUrl(key, 3600);
  return NextResponse.json(
    { key, url, expiresIn: 3600 },
    { headers: { "Cache-Control": "no-store" } }
  );
}
