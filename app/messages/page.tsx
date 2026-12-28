import { Suspense } from "react";
import { ChatWorkspace } from "@/components/stream/chat-workspace";

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-8">
          <div className="h-[640px] w-full animate-pulse rounded-[30px] bg-white/70" />
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
