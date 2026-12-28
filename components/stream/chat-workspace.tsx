"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CornerUpLeft,
  MessageSquareText,
  Paperclip,
  Search,
  Send,
  SmilePlus,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEMO_CLIENT,
  INITIAL_CONVERSATIONS,
  TRAINERS,
  type ChatConversation,
  type ChatMessage,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const QUICK_EMOJIS = ["🔥", "💪", "👏", "✅"];

export function ChatWorkspace() {
  const searchParams = useSearchParams();
  const requestedTrainerId = searchParams.get("trainer");

  const [conversations, setConversations] = useState<ChatConversation[]>(() => {
    if (!requestedTrainerId) return INITIAL_CONVERSATIONS;
    const exists = INITIAL_CONVERSATIONS.some(
      (c) => c.participant_id === requestedTrainerId
    );
    if (exists) return INITIAL_CONVERSATIONS;
    const trainer = TRAINERS.find((t) => t.id === requestedTrainerId);
    if (!trainer) return INITIAL_CONVERSATIONS;
    return [
      {
        id: `conv-${trainer.id}`,
        participant_id: trainer.id,
        participant_name: trainer.display_name,
        participant_role: "trainer",
        participant_specialty: trainer.specialty,
        participant_avatar: trainer.avatar_url,
        online: true,
        unread_count: 0,
        last_message_time: "Now",
        messages: [
          {
            id: `m-welcome-${trainer.id}`,
            sender_id: trainer.id,
            sender_name: trainer.display_name,
            sender_avatar: trainer.avatar_url,
            text: `Hey ${DEMO_CLIENT.display_name.split(" ")[0]}! Ask me anything about my training blocks or 1-on-1 coaching sessions.`,
            time: "Just now",
            reactions: [],
          },
        ],
      },
      ...INITIAL_CONVERSATIONS,
    ];
  });

  const initialConvId = useMemo(() => {
    if (requestedTrainerId) {
      const match = conversations.find(
        (c) => c.participant_id === requestedTrainerId
      );
      if (match) return match.id;
    }
    return conversations[0]?.id ?? "";
  }, [requestedTrainerId, conversations]);

  const [activeConvId, setActiveConvId] = useState(initialConvId);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [threadMessageId, setThreadMessageId] = useState<string | null>(null);
  const [threadDraft, setThreadDraft] = useState("");
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(
    null
  );

  const activeConv =
    conversations.find((c) => c.id === activeConvId) ?? conversations[0];

  const activeThreadMsg = threadMessageId
    ? activeConv?.messages.find((m) => m.id === threadMessageId) ?? null
    : null;

  const filteredConvs = conversations.filter((c) =>
    c.participant_name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const unmessagedTrainers = TRAINERS.filter(
    (t) => !conversations.some((c) => c.participant_id === t.id)
  );

  function selectConversation(id: string) {
    setActiveConvId(id);
    setThreadMessageId(null);
    setReplyingTo(null);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c))
    );
  }

  const nextIdRef = useRef(100);
  function nextId(prefix: string) {
    nextIdRef.current += 1;
    return `${prefix}-${nextIdRef.current}`;
  }

  function startNewTrainerChat(trainerId: string) {
    const trainer = TRAINERS.find((t) => t.id === trainerId);
    if (!trainer) return;
    const newConv: ChatConversation = {
      id: `conv-${trainer.id}`,
      participant_id: trainer.id,
      participant_name: trainer.display_name,
      participant_role: "trainer",
      participant_specialty: trainer.specialty,
      participant_avatar: trainer.avatar_url,
      online: true,
      unread_count: 0,
      last_message_time: "Now",
      messages: [
        {
          id: nextId("m-init"),
          sender_id: trainer.id,
          sender_name: trainer.display_name,
          sender_avatar: trainer.avatar_url,
          text: `Hey ${DEMO_CLIENT.display_name.split(" ")[0]}! Excited to connect—what are you training for right now?`,
          time: "Just now",
          reactions: [],
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvId(newConv.id);
    setThreadMessageId(null);
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;
    const newMsg: ChatMessage = {
      id: nextId("m"),
      sender_id: DEMO_CLIENT.id,
      sender_name: DEMO_CLIENT.display_name,
      sender_avatar: DEMO_CLIENT.avatar_url,
      text: draft.trim(),
      time: "Just now",
      reactions: [],
      quoted: replyingTo
        ? { sender_name: replyingTo.sender_name, text: replyingTo.text }
        : undefined,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              last_message_time: "Just now",
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );
    setDraft("");
    setReplyingTo(null);
  }

  function toggleReaction(messageId: string, emoji: string) {
    if (!activeConv) return;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConv.id) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== messageId) return m;
            const existing = m.reactions.find((r) => r.emoji === emoji);
            if (!existing) {
              return {
                ...m,
                reactions: [
                  ...m.reactions,
                  { emoji, count: 1, reactedByMe: true },
                ],
              };
            }
            const nextCount = existing.reactedByMe
              ? existing.count - 1
              : existing.count + 1;
            const nextReactions =
              nextCount <= 0
                ? m.reactions.filter((r) => r.emoji !== emoji)
                : m.reactions.map((r) =>
                    r.emoji === emoji
                      ? { ...r, count: nextCount, reactedByMe: !r.reactedByMe }
                      : r
                  );
            return { ...m, reactions: nextReactions };
          }),
        };
      })
    );
    setReactionPickerMsgId(null);
  }

  function handleSendThreadReply(e: React.FormEvent) {
    e.preventDefault();
    if (!threadDraft.trim() || !activeConv || !activeThreadMsg) return;
    const reply = {
      id: nextId("tr"),
      sender_id: DEMO_CLIENT.id,
      sender_name: DEMO_CLIENT.display_name,
      sender_avatar: DEMO_CLIENT.avatar_url,
      text: threadDraft.trim(),
      time: "Just now",
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConv.id) return c;
        return {
          ...c,
          messages: c.messages.map((m) =>
            m.id === activeThreadMsg.id
              ? { ...m, thread_replies: [...(m.thread_replies ?? []), reply] }
              : m
          ),
        };
      })
    );
    setThreadDraft("");
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
          Messages
        </h1>
      </div>

      <div className="glass-band grid min-h-[640px] flex-1 overflow-hidden rounded-[30px] lg:grid-cols-12">
        {/* LEFT PANE */}
        <aside className="flex flex-col border-b border-black/[0.06] bg-white/75 lg:col-span-4 lg:border-b-0 lg:border-r xl:col-span-3 dark:border-white/[0.08] dark:bg-[#12151B]/90">
          <div className="p-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8C]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="h-10 w-full rounded-full border border-black/8 bg-[#F4F6F8] pl-9 pr-4 text-xs text-[#111315] placeholder:text-[#767E8C] focus:border-[#5D940D] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#1A1F27] dark:text-white dark:placeholder:text-[#7B8494] dark:focus:border-[#B8F227]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredConvs.map((conv) => {
              const active = conv.id === activeConv?.id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all cursor-pointer",
                    active
                      ? "bg-[#141619] text-white shadow-md dark:bg-[#222832]"
                      : "hover:bg-[#F3F5F7] text-[#111315] dark:text-[#F4F6F9] dark:hover:bg-white/[0.05]"
                  )}
                >
                  <div className="relative shrink-0">
                    <Image
                      src={conv.participant_avatar}
                      alt={conv.participant_name}
                      width={44}
                      height={44}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    {conv.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#9FE61B] ring-2 ring-white dark:ring-[#12151B]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-extrabold">
                        {conv.participant_name}
                      </p>
                      <span
                        className={cn(
                          "font-mono text-[10px] shrink-0",
                          active
                            ? "text-white/60"
                            : "text-[#767E8C] dark:text-[#7B8494]"
                        )}
                      >
                        {conv.last_message_time}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[11px]",
                        active
                          ? "text-white/75"
                          : "text-[#525866] dark:text-[#A1AAB8]"
                      )}
                    >
                      {lastMsg?.text}
                    </p>
                  </div>

                  {conv.unread_count > 0 && !active && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B8F227] px-1.5 font-mono text-[10px] font-extrabold text-[#111315]">
                      {conv.unread_count}
                    </span>
                  )}
                </button>
              );
            })}

            {unmessagedTrainers.length > 0 && (
              <div className="mt-4 border-t border-black/[0.06] pt-3 px-2 dark:border-white/[0.08]">
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#767E8C] dark:text-[#7B8494]">
                  Start New Coach Chat
                </p>
                {unmessagedTrainers.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => startNewTrainerChat(t.id)}
                    className="flex w-full items-center justify-between rounded-xl p-2 text-left text-xs hover:bg-[#F3F5F7] cursor-pointer dark:hover:bg-white/[0.05]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Image
                        src={t.avatar_url}
                        alt={t.display_name}
                        width={28}
                        height={28}
                        className="h-7 w-7 rounded-full object-cover"
                      />
                      <span className="truncate font-bold text-[#111315] dark:text-white">
                        {t.display_name}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANE */}
        {activeConv && (
          <section
            className={cn(
              "flex flex-col bg-[#F9FAFB]/70 dark:bg-[#0D1015]/80",
              activeThreadMsg
                ? "lg:col-span-5 xl:col-span-5"
                : "lg:col-span-8 xl:col-span-9"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white px-5 py-3.5 dark:border-white/[0.08] dark:bg-[#12151B]">
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src={activeConv.participant_avatar}
                  alt={activeConv.participant_name}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <Link
                    href={`/trainers/${activeConv.participant_id}`}
                    className="truncate text-sm font-extrabold text-[#111315] hover:text-[#5D940D] dark:text-white dark:hover:text-[#B8F227]"
                  >
                    {activeConv.participant_name}
                  </Link>
                  <p className="text-[11px] font-medium text-[#525866] dark:text-[#A1AAB8]">
                    {activeConv.participant_specialty} ·{" "}
                    <span className="text-[#5D940D] dark:text-[#B8F227]">
                      {activeConv.online ? "Online" : "Typically replies in 15m"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeConv.active_booking_id ? (
                  <Link
                    href={`/calls/${activeConv.active_booking_id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227] px-4 py-2 text-xs font-extrabold text-[#111315] transition-colors hover:bg-[#A7E418]"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Join 1-on-1 Call
                  </Link>
                ) : (
                  <Link
                    href={`/trainers/${activeConv.participant_id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
                  >
                    <Video className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
                    Book 1-on-1
                  </Link>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {activeConv.messages.map((msg) => {
                const isMine = msg.sender_id === DEMO_CLIENT.id;
                const replyCount = msg.thread_replies?.length ?? 0;

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "group flex gap-3",
                      isMine ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Image
                      src={msg.sender_avatar}
                      alt={msg.sender_name}
                      width={34}
                      height={34}
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
                    />

                    <div
                      className={cn(
                        "max-w-[82%] space-y-1.5",
                        isMine
                          ? "items-end flex flex-col"
                          : "items-start flex flex-col"
                      )}
                    >
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="font-bold text-[#111315] dark:text-white">
                          {isMine ? "You" : msg.sender_name}
                        </span>
                        <span className="font-mono text-[10px] text-[#767E8C] dark:text-[#7B8494]">
                          {msg.time}
                        </span>
                      </div>

                      <div
                        className={cn(
                          "relative rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs",
                          isMine
                            ? "rounded-tr-sm bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                            : "rounded-tl-sm bg-white text-[#111315] border border-black/[0.06] dark:bg-[#171B22] dark:text-[#F4F6F9] dark:border-white/[0.08]"
                        )}
                      >
                        {msg.quoted && (
                          <div
                            className={cn(
                              "mb-2 rounded-xl px-3 py-1.5 text-xs",
                              isMine
                                ? "bg-white/10 text-white/80 dark:bg-black/10 dark:text-[#111315]/80"
                                : "bg-[#F3F5F7] text-[#525866] dark:bg-[#1F252F] dark:text-[#A1AAB8]"
                            )}
                          >
                            <p className="font-bold text-[10px] uppercase tracking-wider opacity-75">
                              Replying to {msg.quoted.sender_name}
                            </p>
                            <p className="line-clamp-1">{msg.quoted.text}</p>
                          </div>
                        )}
                        <p>{msg.text}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {msg.reactions.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => toggleReaction(msg.id, r.emoji)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors cursor-pointer",
                              r.reactedByMe
                                ? "border-[#5D940D] bg-[#EDFBD0] text-[#111315] dark:border-[#B8F227] dark:bg-[#B8F227]/20 dark:text-white"
                                : "border-black/10 bg-white text-[#525866] hover:border-black/20 dark:border-white/12 dark:bg-[#171B22] dark:text-[#A1AAB8]"
                            )}
                          >
                            <span>{r.emoji}</span>
                            <span className="font-mono text-[10px]">
                              {r.count}
                            </span>
                          </button>
                        ))}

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
                            onClick={() => setThreadMessageId(msg.id)}
                            aria-label="Reply in thread"
                            className="rounded-full p-1 hover:bg-[#F3F5F7] hover:text-[#111315] cursor-pointer dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <MessageSquareText className="h-3.5 w-3.5" />
                          </button>

                          {reactionPickerMsgId === msg.id && (
                            <div className="glass-chip absolute bottom-full left-0 z-20 mb-1.5 flex items-center gap-1 rounded-full px-2 py-1">
                              {QUICK_EMOJIS.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => toggleReaction(msg.id, em)}
                                  className="rounded-full p-1 text-sm transition-transform hover:scale-125 cursor-pointer"
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {replyCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setThreadMessageId(msg.id)}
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
              })}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="border-t border-black/[0.06] bg-white p-4 space-y-2.5 dark:border-white/[0.08] dark:bg-[#12151B]"
            >
              {replyingTo && (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4FDE2] px-3.5 py-2 text-xs dark:bg-[#B8F227]/12">
                  <div className="min-w-0">
                    <p className="font-bold text-[#426C07] dark:text-[#B8F227]">
                      Replying to {replyingTo.sender_name}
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

              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#F7F8FA] p-1.5 pl-3 focus-within:border-[#5D940D] focus-within:bg-white dark:border-white/12 dark:bg-[#1A1F27] dark:focus-within:border-[#B8F227]">
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Attach form-check clip (Stream Media Upload)")
                  }
                  aria-label="Attach clip"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#525866] hover:bg-black/5 hover:text-[#111315] cursor-pointer dark:text-[#A1AAB8] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeConv.participant_name}...`}
                  className="w-full bg-transparent text-sm text-[#111315] placeholder:text-[#767E8C] focus:outline-none dark:text-white dark:placeholder:text-[#7B8494]"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141619] text-[#B8F227] transition-transform hover:scale-105 cursor-pointer dark:bg-[#B8F227] dark:text-[#111315]"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </section>
        )}

        {/* RIGHT PANE: Thread Drawer */}
        {activeThreadMsg && (
          <aside className="flex flex-col border-t border-black/[0.06] bg-white lg:col-span-3 lg:border-l lg:border-t-0 xl:col-span-4 dark:border-white/[0.08] dark:bg-[#12151B]">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3.5 dark:border-white/[0.08]">
              <div>
                <h2 className="text-sm font-extrabold text-[#111315] dark:text-white">
                  Thread
                </h2>
                <p className="text-[11px] text-[#767E8C] dark:text-[#A1AAB8]">
                  {activeThreadMsg.thread_replies?.length ?? 0} replies
                </p>
              </div>
              <button
                type="button"
                onClick={() => setThreadMessageId(null)}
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
                    src={activeThreadMsg.sender_avatar}
                    alt={activeThreadMsg.sender_name}
                    width={24}
                    height={24}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <span className="font-extrabold text-[#111315] dark:text-white">
                    {activeThreadMsg.sender_name}
                  </span>
                  <span className="font-mono text-[10px] text-[#767E8C] dark:text-[#7B8494]">
                    {activeThreadMsg.time}
                  </span>
                </div>
                <p className="leading-relaxed text-[#2C313A] dark:text-[#D5DCE6]">
                  {activeThreadMsg.text}
                </p>
              </div>

              <div className="space-y-3 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                {(activeThreadMsg.thread_replies ?? []).length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#767E8C] dark:text-[#7B8494]">
                    No thread replies yet.
                  </p>
                ) : (
                  (activeThreadMsg.thread_replies ?? []).map((reply) => (
                    <div key={reply.id} className="flex gap-2.5">
                      <Image
                        src={reply.sender_avatar}
                        alt={reply.sender_name}
                        width={28}
                        height={28}
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                      <div className="flex-1 rounded-2xl border border-black/[0.06] bg-white p-3 text-xs dark:border-white/[0.08] dark:bg-[#171B22]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#111315] dark:text-white">
                            {reply.sender_name}
                          </span>
                          <span className="font-mono text-[10px] text-[#767E8C] dark:text-[#7B8494]">
                            {reply.time}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-[#525866] dark:text-[#A1AAB8]">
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
              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#F7F8FA] p-1 pl-3.5 focus-within:border-[#5D940D] focus-within:bg-white dark:border-white/12 dark:bg-[#1A1F27] dark:focus-within:border-[#B8F227]">
                <input
                  type="text"
                  value={threadDraft}
                  onChange={(e) => setThreadDraft(e.target.value)}
                  placeholder="Reply in thread..."
                  className="w-full bg-transparent text-xs text-[#111315] placeholder:text-[#767E8C] focus:outline-none dark:text-white dark:placeholder:text-[#7B8494]"
                />
                <button
                  type="submit"
                  aria-label="Send thread reply"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B8F227] text-[#111315] cursor-pointer"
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
