import { VideoCallRoom } from "@/components/stream/video-call-room";
import { BOOKINGS, getBookingById, getTrainerById } from "@/lib/mock-data";

export function generateStaticParams() {
  return BOOKINGS.map((b) => ({ bookingId: b.id }));
}

export default async function CallRoomPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const booking = getBookingById(bookingId) ?? null;
  const trainer = booking ? getTrainerById(booking.trainer_id) ?? null : null;

  return (
    <VideoCallRoom
      bookingId={bookingId}
      initialBooking={booking}
      initialTrainer={trainer}
    />
  );
}
