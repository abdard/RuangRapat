import { z } from "zod";
import type { SessionUser } from "./auth";

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
export const OFFICE_OPEN_MINUTES = 8 * 60; // 08:00 WIB
export const OFFICE_CLOSE_MINUTES = 18 * 60; // 18:00 WIB
export const MIN_DURATION_MINUTES = 30;
export const MAX_DURATION_MINUTES = 240; // 4 hours

export const createBookingSchema = z.object({
  roomId: z.string().min(1, "Ruangan wajib dipilih"),
  title: z.string().trim().min(3, "Judul rapat minimal 3 karakter").max(120),
  notes: z.string().trim().max(500).optional().default(""),
  startTime: z.string().datetime({ offset: true, message: "Format waktu mulai tidak valid" }),
  endTime: z.string().datetime({ offset: true, message: "Format waktu selesai tidak valid" }),
});

export const createRoomSchema = z.object({
  name: z.string().trim().min(2, "Nama ruangan minimal 2 karakter").max(80),
  location: z.string().trim().min(2, "Lokasi minimal 2 karakter").max(120),
  capacity: z.coerce.number().int().min(2, "Kapasitas minimal 2 orang").max(200),
  facilities: z.array(z.string().trim().min(1)).default([]),
});

export const updateRoomSchema = createRoomSchema.partial().extend({
  isActive: z.boolean().optional(),
});

function toWibComponents(date: Date) {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    dateKey: shifted.toISOString().slice(0, 10),
    minutesOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function hasTimeOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
}

export function validateBookingWindow(
  start: Date,
  end: Date,
  now: Date = new Date()
): { ok: true } | { ok: false; error: string } {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { ok: false, error: "Format waktu tidak valid" };
  }

  if (end.getTime() <= start.getTime()) {
    return { ok: false, error: "Waktu selesai harus lebih besar dari waktu mulai" };
  }

  if (start.getTime() < now.getTime()) {
    return { ok: false, error: "Tidak dapat memesan waktu yang sudah lewat" };
  }

  const durationMinutes = (end.getTime() - start.getTime()) / (60 * 1000);
  if (durationMinutes < MIN_DURATION_MINUTES) {
    return { ok: false, error: `Durasi rapat minimal ${MIN_DURATION_MINUTES} menit` };
  }
  if (durationMinutes > MAX_DURATION_MINUTES) {
    return { ok: false, error: "Durasi rapat maksimal 4 jam" };
  }

  const startWib = toWibComponents(start);
  const endWib = toWibComponents(end);

  if (startWib.dateKey !== endWib.dateKey) {
    return { ok: false, error: "Booking harus berada di hari yang sama (WIB)" };
  }

  if (
    startWib.minutesOfDay < OFFICE_OPEN_MINUTES ||
    endWib.minutesOfDay > OFFICE_CLOSE_MINUTES
  ) {
    return { ok: false, error: "Jam operasional ruangan adalah 08:00–18:00 WIB" };
  }

  return { ok: true };
}

export function canCancelBooking(
  actor: SessionUser,
  bookingOwnerId: string
): boolean {
  return actor.role === "ADMIN" || actor.id === bookingOwnerId;
}

export function formatWibTime(date: Date): string {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  const h = String(shifted.getUTCHours()).padStart(2, "0");
  const m = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
