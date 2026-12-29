import { NextResponse, connection } from "next/server";
import {
  getRepwiseStorage,
  getSignedAssetUrl,
  isObjectStorageConfigured,
} from "@/lib/storage";

const ALLOWED_PREFIXES = ["avatars/", "covers/", "lessons/", "attachments/"];

function inferContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".avif")) return "image/avif";
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  return "application/octet-stream";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  await connection();

  if (!isObjectStorageConfigured()) {
    return NextResponse.json(
      { error: "Neon Object Storage is not configured." },
      { status: 503 }
    );
  }

  const { key: segments } = await params;
  if (!segments?.length || segments.some((s) => !s || s === "." || s === "..")) {
    return NextResponse.json({ error: "Invalid asset path." }, { status: 400 });
  }

  const objectKey = segments.join("/");
  if (!ALLOWED_PREFIXES.some((prefix) => objectKey.startsWith(prefix))) {
    return NextResponse.json({ error: "Forbidden asset path." }, { status: 403 });
  }

  try {
    // Redirect video files to a fresh presigned S3 URL so HTTP Range seeking works natively
    if (objectKey.startsWith("lessons/")) {
      const signedUrl = await getSignedAssetUrl(objectKey, 3600);
      return NextResponse.redirect(signedUrl, {
        status: 307,
        headers: { "Cache-Control": "private, max-age=1800" },
      });
    }

    const storage = getRepwiseStorage();
    const file = await storage.download(objectKey);
    const bytes = await file.arrayBuffer();
    const contentType = file.type || inferContentType(objectKey);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (err) {
    console.error("[api/storage/asset] Failed to fetch object:", objectKey, err);
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }
}
