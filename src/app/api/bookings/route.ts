import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  createBookingSchema,
  validateBookingWindow,
  formatWibTime,
} from "@/lib/booking-rules";

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const mine = searchParams.get("mine") === "true";
    const all = searchParams.get("all") === "true";

    if (mine) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
      }
      const bookings = await prisma.booking.findMany({
        where: { userId: user.id },
        include: {
          room: { select: { id: true, name: true, location: true, capacity: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { startTime: "desc" },
      });
      return NextResponse.json({ data: bookings });
    }

    if (all) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
      }
      if (user.role !== "ADMIN") {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      const bookings = await prisma.booking.findMany({
        include: {
          room: { select: { id: true, name: true, location: true, capacity: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { startTime: "desc" },
        take: 100,
      });
      return NextResponse.json({ data: bookings });
    }

    // Default: daily timeline for a given WIB date (YYYY-MM-DD)
    const todayWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const targetDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayWib;
    const dayStart = new Date(`${targetDate}T00:00:00+07:00`);
    const dayEnd = new Date(`${targetDate}T23:59:59.999+07:00`);

    const bookings = await prisma.booking.findMany({
      where: {
        status: "CONFIRMED",
        startTime: { lte: dayEnd },
        endTime: { gte: dayStart },
      },
      include: {
        room: { select: { id: true, name: true, location: true, capacity: true } },
        user: { select: { id: true, name: true } },
      },
      orderBy: { startTime: "asc" },
    });

    return NextResponse.json({ data: bookings });
  } catch (err) {
    console.error("GET /api/bookings error:", err);
    return NextResponse.json({ error: "Gagal memuat jadwal booking" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login untuk membuat booking" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data booking tidak valid" },
        { status: 400 }
      );
    }

    const { roomId, title, notes, startTime, endTime } = parsed.data;
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    const windowCheck = validateBookingWindow(startDate, endDate);
    if (!windowCheck.ok) {
      return NextResponse.json({ error: windowCheck.error }, { status: 400 });
    }

    const booking = await prisma.$transaction(async (tx) => {
      // Lock the target room row to serialize concurrent bookings for the same room
      const lockedRooms = await tx.$queryRaw<Array<{ id: string; isActive: boolean }>>`
        SELECT id, "isActive" FROM "Room" WHERE id = ${roomId} FOR UPDATE
      `;

      const room = lockedRooms[0];
      if (!room) {
        throw new HttpError(404, "Ruangan tidak ditemukan");
      }
      if (!room.isActive) {
        throw new HttpError(400, "Ruangan sedang tidak aktif dan tidak dapat dipesan");
      }

      const conflict = await tx.booking.findFirst({
        where: {
          roomId,
          status: "CONFIRMED",
          startTime: { lt: endDate },
          endTime: { gt: startDate },
        },
        select: { title: true, startTime: true, endTime: true },
      });

      if (conflict) {
        const range = `${formatWibTime(conflict.startTime)}–${formatWibTime(conflict.endTime)} WIB`;
        throw new HttpError(
          409,
          `Slot bentrok dengan "${conflict.title}" (${range})`
        );
      }

      return tx.booking.create({
        data: {
          roomId,
          userId: user.id,
          title,
          notes: notes || null,
          startTime: startDate,
          endTime: endDate,
          status: "CONFIRMED",
        },
        include: {
          room: { select: { id: true, name: true, location: true, capacity: true } },
          user: { select: { id: true, name: true } },
        },
      });
    });

    return NextResponse.json({ data: booking }, { status: 201 });
  } catch (err) {
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/bookings error:", err);
    return NextResponse.json({ error: "Gagal menyimpan booking" }, { status: 500 });
  }
}
