"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  StreamChat,
  type Channel as StreamChannel,
  type LocalMessage,
  type MessageResponse,
} from "stream-chat";
import {
  AlertCircle,
  ArrowRight,
  CornerUpLeft,
  FileText,
  Loader2,
  MessageSquareText,
  Paperclip,
  Search,
  Send,
  SmilePlus,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const QUICK_REACTIONS = [
  { type: "fire", emoji: "🔥" },
  { type: "muscle", emoji: "💪" },
  { type: "clap", emoji: "👏" },
  { type: "check", emoji: "✅" },
] as const;

const EMOJI_BY_TYPE: Record<string, string> = {
  fire: "🔥",
  muscle: "💪",
  clap: "👏",
  check: "✅",
  like: "👍",
  love: "❤️",
};

interface ContactSummary {
  id: string;
  streamId: string;
  role: string;
  display_name: string;
  avatar_url: string;
  specialty: string;
  headline: string;
}

interface BookingSummary {
  id: string;
  client_id: string;
  trainer_id: string;
  stream_call_id: string;
}

interface StreamTokenPayload {
  apiKey: string;
  token: string;
  user: {
    id: string;
    rawId: string;
    name: string;
    image: string;
    role: string;
  };
  contacts: ContactSummary[];
  bookings: BookingSummary[];
}

type AnyStreamMessage = LocalMessage | MessageResponse;

function formatMessageTime(dateValue: unknown): string {
  if (dateValue === undefined || dateValue === null) return "";
  let date: Date;
  if (dateValue instanceof Date) {
    date = dateValue;
  } else if (typeof dateValue === "number") {
    // Stream v10 TimestampNS is nanoseconds (> 1e15); convert to milliseconds
    date = new Date(dateValue > 1e15 ? Math.floor(dateValue / 1e6) : dateValue);
  } else if (typeof dateValue === "string") {
    date = new Date(dateValue);
  } else {
    return "";
  }
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  return new Intl.DateTimeFormat("en-US", {
    ...(isSameDay ? {} : { month: "short", day: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getChannelMessages(channel: StreamChannel | null): AnyStreamMessage[] {
  if (!channel) return [];
  const items = channel.messagePaginator.state.getLatestValue().items ?? [];
  return items.filter((m) => !m.parent_id && !m.deleted_at);
}

function getOtherMember(
  channel: StreamChannel,
  myStreamId: string,
  contactsByStreamId: Map<string, ContactSummary>
): {
  streamId: string;
  profileId: string;
  name: string;
  avatar: string;
  specialty: string;
  role: string;
  online: boolean;
} {
  const members = Object.values(channel.state.members ?? {});
  const other = members.find((m) => m.user_id !== myStreamId);
  const otherStreamId = other?.user_id ?? "";
  const contact = contactsByStreamId.get(otherStreamId);
  const custom = (other?.user?.custom ?? {}) as {
    repwise_role?: string;
    specialty?: string;
  };

  return {
    streamId: otherStreamId,
    profileId: contact?.id ?? otherStreamId,
    name: contact?.display_name ?? other?.user?.name ?? "Repwise Member",
    avatar:
      contact?.avatar_url ??
      other?.user?.image ??
      "/images/coach-marcus.jpg",
    specialty:
      contact?.specialty ??
      (custom.specialty || "Repwise Coaching"),
    role: contact?.role ?? (custom.repwise_role || "trainer"),
    online: Boolean(other?.user?.online),
  };
}

export function ChatWorkspace() {
  const searchParams = useSearchParams();
  const requestedTrainerId = searchParams.get("trainer");

  const [sessionInfo, setSessionInfo] = useState<StreamTokenPayload | null>(
    null
  );
  const [channels, setChannels] = useState<StreamChannel[]>([]);
  const [activeCid, setActiveCid] = useState<string>("");
  const [threadParent, setThreadParent] = useState<AnyStreamMessage | null>(
    null
  );
  const [threadReplies, setThreadReplies] = useState<AnyStreamMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const [isConnecting, setIsConnecting] = useState(true);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [startingChatWith, setStartingChatWith] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<AnyStreamMessage | null>(null);
  const [threadDraft, setThreadDraft] = useState("");
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(
    null
  );
  const [syncVersion, setSyncVersion] = useState(0);

  const clientRef = useRef<StreamChat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const contactsByStreamId = useMemo(() => {
    const map = new Map<string, ContactSummary>();
    for (const c of sessionInfo?.contacts ?? []) {
      map.set(c.streamId, c);
    }
    return map;
  }, [sessionInfo?.contacts]);

  const activeChannel = useMemo(
    () => channels.find((ch) => ch.cid === activeCid) ?? channels[0] ?? null,
    [channels, activeCid]
  );

  const messages = useMemo(() => {
    void syncVersion;
    return getChannelMessages(activeChannel);
  }, [activeChannel, syncVersion]);

  const bumpSync = useCallback(() => {
    setSyncVersion((n) => n + 1);
  }, []);

  const refreshChannelList = useCallback(
    async (client: StreamChat, userId: string): Promise<StreamChannel[]> => {
      const queried = await client.queryChannelsAndHydrate({
        filter_conditions: {
          type: "messaging",
          members: { $in: [userId] },
        },
        sort: [{ field: "last_message_at", direction: -1 }],
        watch: true,
        state: true,
        presence: true,
        limit: 30,
      });
      setChannels(queried);
      return queried;
    },
    []
  );

  const openDirectChannel = useCallback(
    async (targetUserId: string) => {
      const client = clientRef.current;
      if (!client || !sessionInfo) return;
      setStartingChatWith(targetUserId);
      try {
        const res = await fetch("/api/stream/channel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetUserId }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.channelId) {
          toast.error(payload?.error || "Unable to open conversation.");
          return;
        }
        const ch = client.channel("messaging", payload.channelId);
        await ch.watch();
        const updated = await refreshChannelList(client, sessionInfo.user.id);
        const found = updated.find((c) => c.cid === ch.cid) ?? ch;
        if (!updated.some((c) => c.cid === found.cid)) {
          setChannels((prev) => [found, ...prev]);
        }
        setActiveCid(found.cid);
        setThreadParent(null);
        setReplyingTo(null);
        bumpSync();
      } catch {
        toast.error("Could not start conversation.");
      } finally {
        setStartingChatWith(null);
      }
    },
    [sessionInfo, refreshChannelList, bumpSync]
  );

  // Connect Stream Chat client once on mount
  useEffect(() => {
    let cancelled = false;
    let activeClient: StreamChat | null = null;

    async function initStream() {
      setIsConnecting(true);
      setConnectError(null);

      try {
        const res = await fetch("/api/stream/token", { method: "POST" });
        const payload = (await res.json().catch(() => ({}))) as StreamTokenPayload & {
          error?: string;
        };

        if (!res.ok || !payload?.apiKey || !payload?.token) {
          throw new Error(
            payload?.error || "Could not initialize Stream Chat session."
          );
        }

        if (cancelled) return;

        const client = StreamChat.getInstance(payload.apiKey);
        if (client.userID && client.userID !== payload.user.id) {
          await client.disconnectUser();
        }
        if (!client.userID) {
          await client.connectUser(
            {
              id: payload.user.id,
              name: payload.user.name,
              image: payload.user.image.startsWith("http")
                ? payload.user.image
                : `${window.location.origin}${payload.user.image}`,
            },
            payload.token
          );
        }

        if (cancelled) {
          await client.disconnectUser();
          return;
        }

        activeClient = client;
        clientRef.current = client;
        setSessionInfo(payload);

        let initialChannels = await refreshChannelList(client, payload.user.id);

        if (requestedTrainerId && requestedTrainerId !== payload.user.rawId) {
          const chRes = await fetch("/api/stream/channel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetUserId: requestedTrainerId }),
          });
          const chData = await chRes.json().catch(() => ({}));
          if (chRes.ok && chData?.channelId) {
            const direct = client.channel("messaging", chData.channelId);
            await direct.watch();
            initialChannels = await refreshChannelList(client, payload.user.id);
            setActiveCid(direct.cid);
            bumpSync();
          }
        } else if (initialChannels[0]) {
          setActiveCid(initialChannels[0].cid);
          bumpSync();
        }

        setIsConnecting(false);
      } catch (err) {
        if (!cancelled) {
          setConnectError(
            err instanceof Error
              ? err.message
              : "Failed to connect to Stream Chat."
          );
          setIsConnecting(false);
        }
      }
    }

    void initStream();

    return () => {
      cancelled = true;
      if (activeClient) {
        void activeClient.disconnectUser();
      }
    };
  }, [requestedTrainerId, refreshChannelList, bumpSync]);

  // Global client notifications for new channels / incoming messages
  useEffect(() => {
    const client = clientRef.current;
    if (!client || !sessionInfo) return;

    const handleGlobalEvent = () => {
      void refreshChannelList(client, sessionInfo.user.id);
    };

    const unsubNotif = client.on("notification.message_new", handleGlobalEvent);
    const unsubAdded = client.on(
      "notification.added_to_channel",
      handleGlobalEvent
    );

    return () => {
      unsubNotif.unsubscribe();
      unsubAdded.unsubscribe();
    };
  }, [sessionInfo, refreshChannelList]);

  // Active channel message paginator + live events
  useEffect(() => {
    if (!activeChannel || !sessionInfo) return;

    void activeChannel.markRead().catch(() => {});

    const unsubPaginator = activeChannel.messagePaginator.state.subscribe(
      () => {
        bumpSync();
      }
    );

    const onSync = () => {
      bumpSync();
    };

    const onMessageNew = (event: { message?: MessageResponse }) => {
      onSync();
      void activeChannel.markRead().catch(() => {});
      if (
        threadParent &&
        event.message &&
        event.message.parent_id === threadParent.id
      ) {
        setThreadReplies((prev) =>
          prev.some((m) => m.id === event.message!.id)
            ? prev
            : [...prev, event.message!]
        );
      }
    };

    const onTypingStart = (event: {
      user?: { id?: string; name?: string };
    }) => {
      if (event.user?.id && event.user.id !== sessionInfo.user.id) {
        setTypingUser(event.user.name || "Typing");
      }
    };

    const onTypingStop = (event: { user?: { id?: string } }) => {
      if (event.user?.id && event.user.id !== sessionInfo.user.id) {
        setTypingUser(null);
      }
    };

    const subs = [
      activeChannel.on("message.new", onMessageNew),
      activeChannel.on("message.updated", onSync),
      activeChannel.on("message.deleted", onSync),
      activeChannel.on("reaction.new", onSync),
      activeChannel.on("reaction.deleted", onSync),
      activeChannel.on("typing.start", onTypingStart),
      activeChannel.on("typing.stop", onTypingStop),
    ];

    return () => {
      unsubPaginator();
      for (const s of subs) s.unsubscribe();
      setTypingUser(null);
    };
  }, [activeChannel, sessionInfo, bumpSync, threadParent]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeCid]);

  async function openThread(msg: AnyStreamMessage) {
    const client = clientRef.current;
    if (!client) return;
    setThreadParent(msg);
    setLoadingThread(true);
    try {
      const res = await client.getReplies({ parent_id: msg.id }, { limit: 50 });
      setThreadReplies(res.messages ?? []);
    } catch {
      toast.error("Could not load thread replies.");
      setThreadReplies([]);
    } finally {
      setLoadingThread(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeChannel || isSending) return;
    setIsSending(true);
    try {
      await activeChannel.sendMessage({
        message: {
          text,
          quoted_message_id: replyingTo?.id,
        },
      });
      setDraft("");
      setReplyingTo(null);
    } catch {
      toast.error("Failed to send message.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleFileAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeChannel) return;
    setIsUploading(true);
    try {
      // Upload securely to Neon Object Storage and send rich Stream attachment
      const form = new FormData();
      form.append("file", file);
      form.append("folder", "attachments");
      const uploadRes = await fetch("/api/storage/upload", {
        method: "POST",
        body: form,
      });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadData?.url) {
        throw new Error(uploadData?.error || "Upload failed");
      }

      const isImage = file.type.startsWith("image/");
      await activeChannel.sendMessage({
        message: {
          text: isImage ? "" : `Shared file: ${file.name}`,
          attachments: [
            isImage
              ? {
                  type: "image",
                  image_url: uploadData.url,
                  fallback: file.name,
                  custom: {},
                }
              : {
                  type: "file",
                  asset_url: uploadData.url,
                  title: file.name,
                  custom: { mime_type: file.type },
                },
          ],
        },
      });
      toast.success("Attachment sent!");
    } catch {
      toast.error("Could not upload attachment.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  async function toggleReaction(msg: AnyStreamMessage, reactionType: string) {
    if (!activeChannel || !sessionInfo) return;
    setReactionPickerMsgId(null);
    const own = (msg.own_reactions ?? []).some((r) => r.type === reactionType);
    try {
      if (own) {
        await activeChannel.deleteReaction({ id: msg.id, type: reactionType });
      } else {
        await activeChannel.sendReaction(
          { id: msg.id },
          { reaction: { type: reactionType } }
        );
      }
    } catch {
      toast.error("Could not update reaction.");
    }
  }

  async function handleSendThreadReply(e: React.FormEvent) {
    e.preventDefault();
    const text = threadDraft.trim();
    if (!text || !activeChannel || !threadParent) return;
    try {
      await activeChannel.sendMessage({
        message: {
          text,
          parent_id: threadParent.id,
          show_in_channel: false,
        },
      });
      setThreadDraft("");
    } catch {
      toast.error("Failed to send thread reply.");
    }
  }

  const myStreamId = sessionInfo?.user.id ?? "";

  const existingMemberIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ch of channels) {
      for (const m of Object.values(ch.state.members ?? {})) {
        if (m.user_id && m.user_id !== myStreamId) {
          ids.add(m.user_id);
        }
      }
    }
    return ids;
  }, [channels, myStreamId]);

  const unmessagedContacts = useMemo(
    () =>
      (sessionInfo?.contacts ?? []).filter(
        (c) => !existingMemberIds.has(c.streamId)
      ),
    [sessionInfo?.contacts, existingMemberIds]
  );

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter((ch) => {
      const other = getOtherMember(ch, myStreamId, contactsByStreamId);
      return (
        other.name.toLowerCase().includes(q) ||
        other.specialty.toLowerCase().includes(q)
      );
    });
  }, [channels, search, myStreamId, contactsByStreamId]);

  const activeOther = activeChannel
    ? getOtherMember(activeChannel, myStreamId, contactsByStreamId)
    : null;

  const activeBookingForChannel = useMemo(() => {
    if (!activeOther || !sessionInfo) return null;
    return (
      sessionInfo.bookings.find(
        (b) =>
          b.trainer_id === activeOther.profileId ||
          b.client_id === activeOther.profileId
      ) ?? null
    );
  }, [activeOther, sessionInfo]);

  const callHref = activeBookingForChannel
    ? `/calls/${activeBookingForChannel.id}`
    : activeOther
      ? `/calls/coach-${activeOther.profileId}`
      : "/messages";

  if (isConnecting) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16">
        <div className="glass-band flex flex-col items-center gap-3 rounded-[30px] px-10 py-12 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#4A7A07] dark:text-[#B8F227]" />
          <p className="text-sm font-bold text-[#111315] dark:text-white">
            Connecting to Stream Chat...
          </p>
        </div>
      </div>
    );
  }

  if (connectError) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-16">
        <div className="glass-band w-full rounded-[30px] p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="text-xl font-extrabold text-[#111315] dark:text-white">
            Unable to Connect Chat
          </h1>
          <p className="text-sm text-[#4A515D] dark:text-[#A6AFBE]">
            {connectError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-full bg-[#141619] px-5 py-2.5 text-xs font-bold text-white cursor-pointer dark:bg-[#B8F227] dark:text-[#111315]"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
            Messages
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Stream Live
          </span>
        </div>
      </div>

      <div className="glass-band grid min-h-[640px] flex-1 overflow-hidden rounded-[30px] lg:grid-cols-12">
        {/* LEFT PANE: Conversations + Contacts */}
        <aside className="flex min-w-0 flex-col border-b border-black/[0.06] bg-white/75 lg:col-span-4 lg:border-b-0 lg:border-r xl:col-span-3 dark:border-white/[0.08] dark:bg-[#12151B]/90">
          <div className="px-3 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="h-10 w-full rounded-full border border-black/8 bg-[#F4F6F8] pl-9 pr-4 text-xs text-[#111315] placeholder:text-[#5B6370] focus:border-[#4A7A07] focus:bg-white focus:outline-none focus-visible:outline-none dark:border-white/10 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#8C95A6] dark:focus:border-[#B8F227] dark:focus:bg-[#1F252F]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {filteredChannels.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-[#5B6370] dark:text-[#8C95A6]">
                No conversations yet. Pick a coach below to start chatting.
              </p>
            )}

            {filteredChannels.map((ch) => {
              const other = getOtherMember(ch, myStreamId, contactsByStreamId);
              const active = ch.cid === activeChannel?.cid;
              const chMessages = getChannelMessages(ch);
              const lastMsg = chMessages[chMessages.length - 1];
              const unread = ch.countUnread();

              return (
                <button
                  key={ch.cid}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    setActiveCid(ch.cid);
                    setThreadParent(null);
                    setReplyingTo(null);
                  }}
                  className={cn(
                    "flex w-full min-w-0 items-center gap-3 rounded-2xl p-3 text-left transition-all cursor-pointer",
                    active
                      ? "bg-[#141619] text-white shadow-md dark:bg-[#222832]"
                      : "hover:bg-[#F3F5F7] text-[#111315] dark:text-[#F4F6F9] dark:hover:bg-white/[0.05]"
                  )}
                >
                  <div className="relative shrink-0">
                    <Image
                      src={other.avatar}
                      alt={other.name}
                      width={44}
                      height={44}
                      unoptimized={
                        other.avatar.startsWith("http") ||
                        other.avatar.startsWith("/api/")
                      }
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    {other.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#9FE61B] ring-2 ring-white dark:ring-[#12151B]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-extrabold">
                        {other.name}
                      </p>
                      <span
                        className={cn(
                          "font-mono text-[11px] shrink-0",
                          active
                            ? "text-white/75"
                            : "text-[#5B6370] dark:text-[#8C95A6]"
                        )}
                      >
                        {formatMessageTime(lastMsg?.created_at)}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-xs",
                        active
                          ? "text-white/80"
                          : "text-[#4A515D] dark:text-[#A6AFBE]"
                      )}
                    >
                      {lastMsg?.text ||
                        (lastMsg?.attachments?.length
                          ? "📎 Attachment"
                          : "Say hello...")}
                    </p>
                  </div>

                  {unread > 0 && !active && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B8F227] px-1.5 font-mono text-[11px] font-extrabold text-[#111315]">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}

            {unmessagedContacts.length > 0 && (
              <div className="mt-4 border-t border-black/[0.06] pt-3 px-1 dark:border-white/[0.08]">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5B6370] dark:text-[#8C95A6]">
                  Start New Chat
                </p>
                {unmessagedContacts.map((contact) => {
                  const busy = startingChatWith === contact.id;
                  return (
                    <button
                      key={contact.id}
                      type="button"
                      disabled={busy}
                      onClick={() => void openDirectChannel(contact.id)}
                      className="flex w-full items-center justify-between rounded-xl p-2 text-left text-xs hover:bg-[#F3F5F7] disabled:opacity-60 cursor-pointer dark:hover:bg-white/[0.05]"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Image
                          src={contact.avatar_url}
                          alt={contact.display_name}
                          width={28}
                          height={28}
                          unoptimized={
                            contact.avatar_url.startsWith("http") ||
                            contact.avatar_url.startsWith("/api/")
                          }
                          className="h-7 w-7 rounded-full object-cover"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-[#111315] dark:text-white">
                            {contact.display_name}
                          </span>
                          <span className="block truncate text-[10px] text-[#5B6370] dark:text-[#8C95A6]">
                            {contact.specialty}
                          </span>
                        </span>
                      </span>
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4A7A07] dark:text-[#B8F227]" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#4A7A07] dark:text-[#B8F227]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANE: Active Conversation */}
        {activeChannel && activeOther ? (
          <section
            className={cn(
              "flex min-w-0 flex-col bg-[#F9FAFB]/70 dark:bg-[#0D1015]/80",
              threadParent
                ? "lg:col-span-5 xl:col-span-5"
                : "lg:col-span-8 xl:col-span-9"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white px-4 py-3.5 sm:px-5 dark:border-white/[0.08] dark:bg-[#12151B]">
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src={activeOther.avatar}
                  alt={activeOther.name}
                  width={40}
                  height={40}
                  unoptimized={
                    activeOther.avatar.startsWith("http") ||
                    activeOther.avatar.startsWith("/api/")
                  }
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <Link
                    href={
                      activeOther.role === "trainer"
                        ? `/trainers/${activeOther.profileId}`
                        : "/messages"
                    }
                    className="block truncate text-sm font-extrabold text-[#111315] hover:text-[#4A7A07] dark:text-white dark:hover:text-[#B8F227]"
                  >
                    {activeOther.name}
                  </Link>
                  <p className="truncate text-xs font-medium text-[#4A515D] dark:text-[#A6AFBE]">
                    {typingUser ? (
                      <span className="font-bold text-[#4A7A07] dark:text-[#B8F227]">
                        {typingUser} is typing...
                      </span>
                    ) : (
                      <>
                        {activeOther.specialty} ·{" "}
                        <span className="text-[#4A7A07] dark:text-[#B8F227]">
                          {activeOther.online ? "Online" : "Direct Message"}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={callHref}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227] px-4 py-2 text-xs font-extrabold text-[#111315] transition-colors hover:bg-[#A7E418]"
                >
                  <Video className="h-3.5 w-3.5" />
                  {activeBookingForChannel
                    ? "Join 1-on-1 Call"
                    : "Start Video Call"}
                </Link>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center space-y-2">
                  <p className="text-sm font-bold text-[#111315] dark:text-white">
                    Start your conversation with {activeOther.name}
                  </p>
                  <p className="max-w-xs text-xs text-[#5B6370] dark:text-[#8C95A6]">
                    Send a message, drop a form-check clip, react with emojis, or
                    start a live 1-on-1 video call above.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.user?.id === myStreamId;
                  const replyCount = msg.reply_count ?? 0;
                  const senderAvatar =
                    msg.user?.image ||
                    (isMine ? sessionInfo?.user.image : activeOther.avatar) ||
                    "/images/coach-kenji.jpg";
                  const senderName =
                    msg.user?.name || (isMine ? "You" : activeOther.name);

                  const reactionEntries = Object.entries(
                    msg.reaction_counts ?? {}
                  ).filter(([, count]) => count > 0);
                  const ownReactionSet = new Set(
                    (msg.own_reactions ?? []).map((r) => r.type)
                  );

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "group flex min-w-0 gap-3",
                        isMine ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <Image
                        src={senderAvatar}
                        alt={senderName}
                        width={34}
                        height={34}
                        unoptimized={
                          senderAvatar.startsWith("http") ||
                          senderAvatar.startsWith("/api/")
                        }
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
                      />

                      <div
                        className={cn(
                          "min-w-0 max-w-[82%] space-y-1.5 flex flex-col",
                          isMine ? "items-end" : "items-start"
                        )}
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#111315] dark:text-white">
                            {isMine ? "You" : senderName}
                          </span>
                          <span className="font-mono text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                            {formatMessageTime(msg.created_at)}
                          </span>
                        </div>

                        <div
                          className={cn(
                            "relative max-w-full rounded-2xl px-4 py-3 text-sm leading-relaxed break-words space-y-2",
                            isMine
                              ? "rounded-tr-sm bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                              : "rounded-tl-sm bg-[#EFF2F6] text-[#111315] dark:bg-[#1B2029] dark:text-[#F4F6F9]"
                          )}
                        >
                          {msg.quoted_message && (
                            <div
                              className={cn(
                                "rounded-xl px-3 py-1.5 text-xs",
                                isMine
                                  ? "bg-white/10 text-white/85 dark:bg-black/10 dark:text-[#111315]/85"
                                  : "bg-white/80 text-[#4A515D] dark:bg-white/[0.06] dark:text-[#A6AFBE]"
                              )}
                            >
                              <p className="font-bold text-[11px] uppercase tracking-wider opacity-80">
                                Replying to{" "}
                                {msg.quoted_message.user?.name ?? "message"}
                              </p>
                              <p className="line-clamp-1">
                                {msg.quoted_message.text}
                              </p>
                            </div>
                          )}

                          {msg.text && <p className="break-words">{msg.text}</p>}

                          {(msg.attachments ?? []).map((att, idx) =>
                            att.image_url ? (
                              <a
                                key={idx}
                                href={att.image_url}
                                target="_blank"
                                rel="noreferrer"
                                className="block overflow-hidden rounded-xl"
                              >
                                <Image
                                  src={att.image_url}
                                  alt={att.fallback || "Attachment"}
                                  width={320}
                                  height={220}
                                  unoptimized
                                  className="max-h-60 w-auto rounded-xl object-cover"
                                />
                              </a>
                            ) : att.asset_url ? (
                              <a
                                key={idx}
                                href={att.asset_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 rounded-xl bg-black/10 px-3 py-2 text-xs font-semibold underline"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                {att.title || "Download file"}
                              </a>
                            ) : null
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {reactionEntries.map(([type, count]) => {
                            const reacted = ownReactionSet.has(type);
                            return (
                              <button
                                key={type}
                                type="button"
                                onClick={() => void toggleReaction(msg, type)}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors cursor-pointer",
                                  reacted
                                    ? "border-[#4A7A07] bg-[#EDFBD0] text-[#111315] dark:border-[#B8F227] dark:bg-[#B8F227]/20 dark:text-white"
                                    : "border-black/10 bg-white text-[#4A515D] hover:border-black/20 dark:border-white/12 dark:bg-[#171B22] dark:text-[#A6AFBE]"
                                )}
                              >
                                <span>{EMOJI_BY_TYPE[type] ?? type}</span>
                                <span className="font-mono text-[11px]">
                                  {count}
                                </span>
                              </button>
                            );
                          })}

                          <div className="relative inline-flex items-center gap-0.5 rounded-full bg-white/90 border border-black/8 px-1.5 py-0.5 text-[#525866] opacity-90 transition-opacity group-hover:opacity-100 dark:bg-[#171B22] dark:border-white/10 dark:text-[#A1AAB8]">
                            <button
                              type="button"
                              onClick={() =>
                                setReactionPickerMsgId((curr) =>
                                  curr === msg.id ? null : msg.id
                                )
                              }
                              aria-label="Add reaction"
                              className="rounded-full p-1 hover:bg-[#F3F5F7] hover:text-[#111315] cursor-pointer dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <SmilePlus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplyingTo(msg)}
                              aria-label="Quote reply"
                              className="rounded-full p-1 hover:bg-[#F3F5F7] hover:text-[#111315] cursor-pointer dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <CornerUpLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void openThread(msg)}
                              aria-label="Reply in thread"
                              className="rounded-full p-1 hover:bg-[#F3F5F7] hover:text-[#111315] cursor-pointer dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <MessageSquareText className="h-3.5 w-3.5" />
                            </button>

                            {reactionPickerMsgId === msg.id && (
                              <div className="glass-chip absolute bottom-full left-0 z-20 mb-1.5 flex items-center gap-1 rounded-full px-2 py-1">
                                {QUICK_REACTIONS.map((item) => (
                                  <button
                                    key={item.type}
                                    type="button"
                                    onClick={() =>
                                      void toggleReaction(msg, item.type)
                                    }
                                    className="rounded-full p-1 text-sm transition-transform hover:scale-125 cursor-pointer"
                                  >
                                    {item.emoji}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {replyCount > 0 && (
                            <button
                              type="button"
                              onClick={() => void openThread(msg)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#EDFBD0] px-2.5 py-0.5 text-[11px] font-bold text-[#426C07] hover:bg-[#B8F227] cursor-pointer dark:bg-[#B8F227]/15 dark:text-[#B8F227] dark:hover:bg-[#B8F227] dark:hover:text-[#111315]"
                            >
                              <MessageSquareText className="h-3 w-3" />
                              {replyCount}{" "}
                              {replyCount === 1 ? "reply" : "replies"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={handleSendMessage}
              className="border-t border-black/[0.06] bg-white p-4 space-y-2.5 dark:border-white/[0.08] dark:bg-[#12151B]"
            >
              {replyingTo && (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4FDE2] px-3.5 py-2 text-xs dark:bg-[#B8F227]/12">
                  <div className="min-w-0">
                    <p className="font-bold text-[#426C07] dark:text-[#B8F227]">
                      Replying to {replyingTo.user?.name ?? "message"}
                    </p>
                    <p className="truncate text-[#525866] dark:text-[#A1AAB8]">
                      {replyingTo.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cancel reply"
                    className="rounded-full p-1 text-[#525866] hover:bg-black/5 cursor-pointer dark:text-[#A1AAB8] dark:hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileAttach}
                className="sr-only"
              />

              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#F7F8FA] p-1.5 pl-3 focus-within:border-[#4A7A07] focus-within:bg-white dark:border-white/12 dark:bg-[#1A1F27] dark:focus-within:border-[#B8F227] dark:focus-within:bg-[#1F252F]">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach image or file"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#525866] hover:bg-black/5 hover:text-[#111315] disabled:opacity-50 cursor-pointer dark:text-[#A1AAB8] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Paperclip className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    void activeChannel.keystroke().catch(() => {});
                  }}
                  aria-label={`Message ${activeOther.name}`}
                  placeholder={`Message ${activeOther.name}...`}
                  className="w-full min-w-0 bg-transparent text-sm text-[#111315] placeholder:text-[#5B6370] focus:outline-none focus-visible:outline-none dark:text-white dark:placeholder:text-[#8C95A6]"
                />
                <button
                  type="submit"
                  disabled={isSending || !draft.trim()}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141619] text-[#B8F227] transition-transform hover:scale-105 disabled:opacity-50 cursor-pointer dark:bg-[#B8F227] dark:text-[#111315]"
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section className="flex flex-1 flex-col items-center justify-center p-8 text-center lg:col-span-8 xl:col-span-9">
            <p className="text-base font-extrabold text-[#111315] dark:text-white">
              Select a coach to start messaging
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#5B6370] dark:text-[#8C95A6]">
              Pick any coach from the left sidebar to open a real-time Stream
              Chat channel or launch a 1-on-1 video call.
            </p>
          </section>
        )}

        {/* RIGHT PANE: Live Thread Drawer */}
        {threadParent && (
          <aside className="flex min-w-0 flex-col border-t border-black/[0.06] bg-white lg:col-span-3 lg:border-l lg:border-t-0 xl:col-span-4 dark:border-white/[0.08] dark:bg-[#12151B]">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3.5 dark:border-white/[0.08]">
              <div>
                <h2 className="text-sm font-extrabold text-[#111315] dark:text-white">
                  Thread
                </h2>
                <p className="text-xs text-[#5B6370] dark:text-[#A6AFBE]">
                  {threadReplies.length}{" "}
                  {threadReplies.length === 1 ? "reply" : "replies"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setThreadParent(null)}
                aria-label="Close thread"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#111315] hover:bg-[#E5E8EE] cursor-pointer dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl bg-[#F4F6F8] p-3.5 text-xs space-y-1.5 dark:bg-[#1A1F27]">
                <div className="flex items-center gap-2">
                  <Image
                    src={threadParent.user?.image || "/images/coach-kenji.jpg"}
                    alt={threadParent.user?.name ?? "Sender"}
                    width={24}
                    height={24}
                    unoptimized
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <span className="font-extrabold text-[#111315] dark:text-white">
                    {threadParent.user?.name ?? "Member"}
                  </span>
                  <span className="font-mono text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                    {formatMessageTime(threadParent.created_at)}
                  </span>
                </div>
                <p className="leading-relaxed text-[#2C313A] dark:text-[#D5DCE6]">
                  {threadParent.text}
                </p>
              </div>

              <div className="space-y-3 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                {loadingThread ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-4 w-4 animate-spin text-[#5B6370]" />
                  </div>
                ) : threadReplies.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#5B6370] dark:text-[#8C95A6]">
                    No thread replies yet.
                  </p>
                ) : (
                  threadReplies.map((reply) => (
                    <div key={reply.id} className="flex gap-2.5">
                      <Image
                        src={reply.user?.image || "/images/coach-kenji.jpg"}
                        alt={reply.user?.name ?? "Sender"}
                        width={28}
                        height={28}
                        unoptimized
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1 rounded-2xl bg-[#F4F6F8] p-3 text-xs dark:bg-[#1A1F27]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111315] dark:text-white">
                            {reply.user?.name ?? "Member"}
                          </span>
                          <span className="font-mono text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                            {formatMessageTime(reply.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed break-words text-[#4A515D] dark:text-[#A6AFBE]">
                          {reply.text}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleSendThreadReply}
              className="border-t border-black/[0.06] p-3 dark:border-white/[0.08]"
            >
              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#F7F8FA] p-1 pl-3.5 focus-within:border-[#4A7A07] focus-within:bg-white dark:border-white/12 dark:bg-[#1A1F27] dark:focus-within:border-[#B8F227] dark:focus-within:bg-[#1F252F]">
                <input
                  type="text"
                  value={threadDraft}
                  onChange={(e) => setThreadDraft(e.target.value)}
                  aria-label="Reply in thread"
                  placeholder="Reply in thread..."
                  className="w-full min-w-0 bg-transparent text-xs text-[#111315] placeholder:text-[#5B6370] focus:outline-none focus-visible:outline-none dark:text-white dark:placeholder:text-[#8C95A6]"
                />
                <button
                  type="submit"
                  disabled={!threadDraft.trim()}
                  aria-label="Send thread reply"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B8F227] text-[#111315] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
