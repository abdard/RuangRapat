import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { canCancelBooking } from "@/lib/booking-rules";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });
    }

    if (!canCancelBooking(user, existing.userId)) {
      return NextResponse.json(
        { error: "Kamu tidak memiliki izin membatalkan booking ini" },
        { status: 403 }
      );
    }

    if (existing.status === "CANCELLED") {
      return NextResponse.json({ data: existing });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("PATCH /api/bookings/[id]/cancel error:", err);
    return NextResponse.json({ error: "Gagal membatalkan booking" }, { status: 500 });
  }
}
