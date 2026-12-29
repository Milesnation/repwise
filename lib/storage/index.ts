import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

export const REPWISE_BUCKET = "repwise";

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim() &&
      process.env.AWS_ENDPOINT_URL_S3?.trim()
  );
}

let cachedFiles: Files | null = null;

export function getRepwiseStorage(): Files {
  if (cachedFiles) return cachedFiles;
  if (!isObjectStorageConfigured()) {
    throw new Error(
      "Neon Object Storage AWS_* env vars are not set. Run `neon deploy` or `neon env pull`."
    );
  }
  cachedFiles = new Files({
    adapter: neon({ bucket: REPWISE_BUCKET }),
  });
  return cachedFiles;
}

export async function uploadUserAsset(options: {
  userId: string;
  folder: "avatars" | "covers" | "lessons" | "attachments";
  filename: string;
  body: Buffer | Uint8Array | Blob | string;
  contentType: string;
}): Promise<{ key: string; url: string }> {
  const storage = getRepwiseStorage();
  const safeName = options.filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file";

  const key = `${options.folder}/${options.userId}/${crypto.randomUUID()}-${safeName}`;
  await storage.upload(key, options.body, {
    contentType: options.contentType,
  });
  const url = await storage.url(key, { expiresIn: 3600 });
  return { key, url };
}

export async function getSignedAssetUrl(
  key: string,
  expiresIn = 3600
): Promise<string> {
  const storage = getRepwiseStorage();
  return storage.url(key, { expiresIn });
}

export async function deleteUserAsset(key: string): Promise<void> {
  const storage = getRepwiseStorage();
  await storage.delete(key);
}
