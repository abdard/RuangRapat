import { PrismaClient, Role, BookingStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function jakartaTime(dayOffset: number, hour: number, minute = 0): Date {
  const now = new Date();
  const jakartaNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = jakartaNow.getUTCFullYear();
  const month = jakartaNow.getUTCMonth();
  const day = jakartaNow.getUTCDate() + dayOffset;
  return new Date(Date.UTC(year, month, day, hour - 7, minute, 0, 0));
}

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@ruangrapat.demo" },
    update: {},
    create: {
      name: "Daffa Admin",
      email: "admin@ruangrapat.demo",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: "karyawan@ruangrapat.demo" },
    update: {},
    create: {
      name: "Budi Santoso",
      email: "karyawan@ruangrapat.demo",
      passwordHash,
      role: Role.EMPLOYEE,
    },
  });

  const roomsData = [
    {
      name: "Ruang Merapi",
      location: "Lantai 2 · Sayap Timur",
      capacity: 10,
      facilities: ["Proyektor", "Whiteboard", "Video Conf"],
    },
    {
      name: "Ruang Bromo",
      location: "Lantai 2 · Sayap Barat",
      capacity: 6,
      facilities: ["TV 55\"", "Whiteboard"],
    },
    {
      name: "Ruang Rinjani",
      location: "Lantai 3 · Utara",
      capacity: 14,
      facilities: ["Proyektor", "Video Conf", "Whiteboard", "Sound System"],
    },
    {
      name: "Ruang Semeru",
      location: "Lantai 3 · Tengah",
      capacity: 4,
      facilities: ["TV 43\"", "Whiteboard"],
    },
    {
      name: "Ruang Kerinci",
      location: "Lantai 4 · Eksekutif",
      capacity: 8,
      facilities: ["TV 65\"", "Video Conf", "Whiteboard"],
    },
  ];

  const rooms = [];
  for (const r of roomsData) {
    const room = await prisma.room.upsert({
      where: { name: r.name },
      update: {},
      create: r,
    });
    rooms.push(room);
  }

  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0) {
    await prisma.booking.createMany({
      data: [
        {
          roomId: rooms[0].id,
          userId: employee.id,
          title: "Sprint Planning Q4",
          notes: "Review backlog fitur utama dan estimasi kapasitas tim.",
          startTime: jakartaTime(0, 9, 0),
          endTime: jakartaTime(0, 10, 30),
          status: BookingStatus.CONFIRMED,
        },
        {
          roomId: rooms[1].id,
          userId: admin.id,
          title: "Sync Design & Frontend",
          notes: "Finalisasi komponen timeline ruangan.",
          startTime: jakartaTime(0, 11, 0),
          endTime: jakartaTime(0, 12, 0),
          status: BookingStatus.CONFIRMED,
        },
        {
          roomId: rooms[2].id,
          userId: admin.id,
          title: "All-Hands Mingguan",
          notes: "Update progres proyek dari seluruh divisi.",
          startTime: jakartaTime(0, 14, 0),
          endTime: jakartaTime(0, 15, 30),
          status: BookingStatus.CONFIRMED,
        },
        {
          roomId: rooms[0].id,
          userId: employee.id,
          title: "Code Review Backend API",
          notes: "Bahas concurrency lock dan test coverage.",
          startTime: jakartaTime(1, 10, 0),
          endTime: jakartaTime(1, 11, 30),
          status: BookingStatus.CONFIRMED,
        },
      ],
    });
  }

  console.log("Seed RUANGRAPAT selesai:", {
    users: [admin.email, employee.email],
    rooms: rooms.length,
  });
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
