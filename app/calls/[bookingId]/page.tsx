import { Suspense } from "react";
import { connection } from "next/server";
import { VideoCallRoom } from "@/components/stream/video-call-room";

async function CallRoomLoader({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  await connection();
  const { bookingId } = await params;
  return <VideoCallRoom bookingId={bookingId} />;
}

export default function CallRoomPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0C0E12] text-white">
          <div className="h-10 w-56 animate-pulse rounded-full bg-white/10" />
        </div>
      }
    >
      <CallRoomLoader params={params} />
    </Suspense>
  );
}
