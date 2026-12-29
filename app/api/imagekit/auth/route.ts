import { NextResponse, connection } from "next/server";
import { auth } from "@/lib/auth/server";
import {
  getImageKitUploadAuth,
  isImageKitConfigured,
} from "@/lib/imagekit/server";

export async function GET() {
  await connection();

  if (!isImageKitConfigured()) {
    return NextResponse.json(
      { error: "ImageKit is not configured in .env." },
      { status: 503 }
    );
  }

  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const authParams = getImageKitUploadAuth();
  return NextResponse.json(authParams, {
    headers: { "Cache-Control": "no-store" },
  });
}
