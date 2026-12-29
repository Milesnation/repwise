"use client";

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();

export function extractAuthErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!err) return fallback;

  if (typeof err === "string") {
    return err || fallback;
  }

  if (typeof err === "object") {
    const record = err as Record<string, unknown>;

    // Better Auth / AuthHttpError nested `{ error: { message, code } }`
    if (record.error && typeof record.error === "object") {
      const inner = record.error as Record<string, unknown>;
      if (typeof inner.message === "string" && inner.message.trim()) {
        return inner.message;
      }
      if (typeof inner.statusText === "string" && inner.statusText.trim()) {
        return inner.statusText;
      }
    }

    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }

    if (typeof record.statusText === "string" && record.statusText.trim()) {
      return record.statusText;
    }
  }

  return fallback;
}
