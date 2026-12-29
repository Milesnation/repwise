import "server-only";
import { createHmac, randomUUID } from "node:crypto";

export function isImageKitConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY?.trim() &&
      process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim() &&
      process.env.IMAGEKIT_PRIVATE_KEY?.trim()
  );
}

export function getImageKitUploadAuth(): {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
} {
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY?.trim();
  const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();

  if (!publicKey || !urlEndpoint || !privateKey) {
    throw new Error(
      "ImageKit is not configured. Set NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY, NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT, and IMAGEKIT_PRIVATE_KEY in .env."
    );
  }

  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 60 * 30; // 30 minutes
  const signature = createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return { token, expire, signature, publicKey, urlEndpoint };
}
