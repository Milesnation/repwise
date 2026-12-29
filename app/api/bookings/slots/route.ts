import { NextResponse, connection } from "next/server";
import { and, eq, gte, lt, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookings } from "@/lib/db/schema";

export async function GET(request: Request) {
  await connection();

  const { searchParams } = new URL(request.url);
  const trainerId = searchParams.get("trainerId")?.trim();
  const dateStr = searchParams.get("date")?.trim();

  if (!trainerId || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json(
      { error: "trainerId and date (YYYY-MM-DD) are required." },
      { status: 400 }
    );
  }

  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(`${dateStr}T23:59:59.999Z`);

  const rows = await db
    .select({ scheduled_at: bookings.scheduled_at })
    .from(bookings)
    .where(
      and(
        eq(bookings.trainer_id, trainerId),
        ne(bookings.status, "cancelled"),
        gte(bookings.scheduled_at, start),
        lt(bookings.scheduled_at, end)
      )
    );

  const bookedSlots = rows.map((r) => {
    const h = String(r.scheduled_at.getUTCHours()).padStart(2, "0");
    const m = String(r.scheduled_at.getUTCMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  });

  return NextResponse.json(
    { trainerId, date: dateStr, bookedSlots },
    { headers: { "Cache-Control": "no-store" } }
  );
}
