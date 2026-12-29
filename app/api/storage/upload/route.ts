import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import {
  isObjectStorageConfigured,
  uploadUserAsset,
} from "@/lib/storage";

const ALLOWED_FOLDERS = new Set([
  "avatars",
  "covers",
  "lessons",
  "attachments",
] as const);

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MiB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MiB

export async function POST(request: Request) {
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

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: "Expected multipart/form-data payload." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing file field in upload." },
      { status: 400 }
    );
  }

  const rawFolder = String(formData.get("folder") ?? "avatars");
  const folder = ALLOWED_FOLDERS.has(
    rawFolder as "avatars" | "covers" | "lessons" | "attachments"
  )
    ? (rawFolder as "avatars" | "covers" | "lessons" | "attachments")
    : "avatars";

  const maxBytes = folder === "lessons" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size === 0 || file.size > maxBytes) {
    return NextResponse.json(
      {
        error: `File must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = file.type || "application/octet-stream";

  const uploaded = await uploadUserAsset({
    userId: session.user.id,
    folder,
    filename: file.name || "upload.bin",
    body: bytes,
    contentType,
  });

  const permanentUrl = `/api/storage/asset/${uploaded.key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  return NextResponse.json(
    {
      key: uploaded.key,
      url: permanentUrl,
      signedUrl: uploaded.url,
      size: file.size,
      contentType,
    },
    { status: 201 }
  );
}
