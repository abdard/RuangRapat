import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { createRoomSchema } from "@/lib/booking-rules";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive") === "true";
    const user = includeInactive ? await getSessionUser() : null;
    const showAll = includeInactive && user?.role === "ADMIN";

    const rooms = await prisma.room.findMany({
      where: showAll ? undefined : { isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return NextResponse.json({ data: rooms });
  } catch (err) {
    console.error("GET /api/rooms error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar ruangan" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat menambah ruangan" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data ruangan tidak valid" },
        { status: 400 }
      );
    }

    const room = await prisma.room.create({ data: parsed.data });
    return NextResponse.json({ data: room }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "Nama ruangan sudah digunakan" }, { status: 409 });
    }
    console.error("POST /api/rooms error:", err);
    return NextResponse.json({ error: "Gagal menambah ruangan" }, { status: 500 });
  }
}
