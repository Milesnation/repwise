import "server-only";
import { createHash } from "node:crypto";
import { StreamClient } from "@stream-io/node-sdk";

export interface StreamProfileInput {
  id: string;
  display_name: string;
  avatar_url?: string | null;
  role?: string | null;
  specialty?: string | null;
}

export function isStreamConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_STREAM_API_KEY?.trim() &&
      process.env.STREAM_API_SECRET?.trim()
  );
}

export function getStreamApiKey(): string {
  const key = process.env.NEXT_PUBLIC_STREAM_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "NEXT_PUBLIC_STREAM_API_KEY is not configured. Add it to .env."
    );
  }
  return key;
}

function getStreamApiSecret(): string {
  const secret = process.env.STREAM_API_SECRET?.trim();
  if (!secret) {
    throw new Error("STREAM_API_SECRET is not configured. Add it to .env.");
  }
  return secret;
}

export function toStreamUserId(rawId: string): string {
  return rawId.replace(/[^a-zA-Z0-9@_-]/g, "_").slice(0, 64);
}

export function buildDeterministicRoomId(
  prefix: string,
  userA: string,
  userB: string
): string {
  const pair = [toStreamUserId(userA), toStreamUserId(userB)].sort().join(":");
  const digest = createHash("sha256").update(pair).digest("hex").slice(0, 20);
  return `${prefix}-${digest}`;
}

declare global {
  var __repwiseStreamServer: StreamClient | undefined;
}

export function getStreamServerClient(): StreamClient {
  if (!globalThis.__repwiseStreamServer) {
    globalThis.__repwiseStreamServer = new StreamClient(
      getStreamApiKey(),
      getStreamApiSecret()
    );
  }
  return globalThis.__repwiseStreamServer;
}

function resolveAbsoluteImage(
  image: string | null | undefined
): string | undefined {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${appUrl}${image.startsWith("/") ? image : `/${image}`}`;
}

export async function upsertStreamProfiles(
  profilesList: StreamProfileInput[]
): Promise<void> {
  if (profilesList.length === 0) return;

  const client = getStreamServerClient();
  const users = profilesList.map((p) => ({
    id: toStreamUserId(p.id),
    name: p.display_name,
    image: resolveAbsoluteImage(p.avatar_url),
    role: "user",
    custom: {
      repwise_role: p.role ?? "client",
      specialty: p.specialty ?? "",
    },
  }));

  await client.upsertUsers(users);
}

export function createStreamUserToken(rawUserId: string): string {
  const client = getStreamServerClient();
  return client.generateUserToken({
    user_id: toStreamUserId(rawUserId),
    validity_in_seconds: 60 * 60 * 6,
  });
}

export async function ensureDirectChannel(
  currentUser: StreamProfileInput,
  targetUser: StreamProfileInput
): Promise<{ channelId: string; cid: string }> {
  await upsertStreamProfiles([currentUser, targetUser]);

  const client = getStreamServerClient();
  const meId = toStreamUserId(currentUser.id);
  const targetId = toStreamUserId(targetUser.id);
  const channelId = buildDeterministicRoomId("dm", meId, targetId);

  const channel = client.chat.channel("messaging", channelId);
  await channel.getOrCreate({
    data: {
      created_by_id: meId,
      members: [{ user_id: meId }, { user_id: targetId }],
    },
  });

  return {
    channelId,
    cid: `messaging:${channelId}`,
  };
}

export async function ensureVideoCall(options: {
  callId: string;
  creator: StreamProfileInput;
  participants: StreamProfileInput[];
  focusNote?: string;
}): Promise<{ callId: string; callType: "default" }> {
  const uniqueMap = new Map<string, StreamProfileInput>();
  uniqueMap.set(options.creator.id, options.creator);
  for (const p of options.participants) {
    uniqueMap.set(p.id, p);
  }
  const allProfiles = Array.from(uniqueMap.values());
  await upsertStreamProfiles(allProfiles);

  const client = getStreamServerClient();
  const call = client.video.call("default", options.callId);

  await call.getOrCreate({
    data: {
      created_by_id: toStreamUserId(options.creator.id),
      members: allProfiles.map((p) => ({
        user_id: toStreamUserId(p.id),
        role: p.id === options.creator.id ? "admin" : "user",
      })),
      custom: {
        focus_note: options.focusNote ?? "1-on-1 Repwise Coaching Session",
      },
    },
  });

  return { callId: options.callId, callType: "default" };
}
