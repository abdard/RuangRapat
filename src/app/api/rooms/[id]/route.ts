import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { updateRoomSchema } from "@/lib/booking-rules";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengubah ruangan" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data ruangan tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.room.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2025") {
        return NextResponse.json({ error: "Ruangan tidak ditemukan" }, { status: 404 });
      }
      if (err.code === "P2002") {
        return NextResponse.json({ error: "Nama ruangan sudah digunakan" }, { status: 409 });
      }
    }
    console.error("PATCH /api/rooms/[id] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui ruangan" }, { status: 500 });
  }
}
