"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Plus,
  RefreshCw,
  MapPin,
} from "lucide-react";
import { BookingModal, type RoomItem } from "./BookingModal";
import type { SessionUser } from "@/lib/auth";

interface BookingItem {
  id: string;
  roomId: string;
  userId: string;
  title: string;
  notes: string | null;
  startTime: string;
  endTime: string;
  status: "CONFIRMED" | "CANCELLED";
  user: { id: string; name: string };
}

interface ScheduleTimelineProps {
  user: SessionUser | null;
}

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]; // 08:00 -> 18:00 (10 blocks)
const TOTAL_MINUTES = 10 * 60; // 600 minutes
const START_MINUTE_OF_DAY = 8 * 60;

function getTodayWib(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function toWibMinutes(iso: string): number {
  const shifted = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

function formatWibClock(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return `${String(shifted.getUTCHours()).padStart(2, "0")}:${String(
    shifted.getUTCMinutes()
  ).padStart(2, "0")}`;
}

export function ScheduleTimeline({ user }: ScheduleTimelineProps) {
  const router = useRouter();
  const [date, setDate] = useState<string>(getTodayWib);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [selectedFacility, setSelectedFacility] = useState<string>("ALL");

  const [modalState, setModalState] = useState<{
    room: RoomItem;
    startHour: string;
    endHour: string;
  } | null>(null);

  const loadData = useCallback(async (targetDate: string) => {
    setLoading(true);
    setFetchError(null);
    try {
      const [roomsRes, bookingsRes] = await Promise.all([
        fetch("/api/rooms"),
        fetch(`/api/bookings?date=${targetDate}`),
      ]);
      const roomsJson = await roomsRes.json();
      const bookingsJson = await bookingsRes.json();
      if (!roomsRes.ok || !bookingsRes.ok) {
        setFetchError(roomsJson.error || bookingsJson.error || "Gagal memuat data jadwal");
        return;
      }
      setRooms(roomsJson.data ?? []);
      setBookings(bookingsJson.data ?? []);
    } catch {
      setFetchError("Tidak dapat terhubung ke server. Periksa koneksi database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(date);
  }, [date, loadData]);

  const allFacilities = useMemo(() => {
    const set = new Set<string>();
    rooms.forEach((r) => r.facilities.forEach((f) => set.add(f)));
    return Array.from(set).sort();
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (minCapacity > 0 && r.capacity < minCapacity) return false;
      if (selectedFacility !== "ALL" && !r.facilities.includes(selectedFacility)) {
        return false;
      }
      return true;
    });
  }, [rooms, minCapacity, selectedFacility]);

  function openBookingModal(room: RoomItem, hour: number) {
    if (!user) {
      router.push("/login");
      return;
    }
    const startHour = `${String(hour).padStart(2, "0")}:00`;
    const endHour = `${String(Math.min(hour + 1, 18)).padStart(2, "0")}:00`;
    setModalState({ room, startHour, endHour });
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Control bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Jadwal Ruang Rapat
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Klik slot kosong pada jam operasional 08:00–18:00 WIB untuk memesan ruangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date navigation */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs">
            <button
              type="button"
              onClick={() => setDate((d) => shiftDate(d, -1))}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Hari sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="border-x border-slate-200 px-2.5 py-1 text-sm font-medium text-slate-900 tabular-time focus:outline-none"
              aria-label="Pilih tanggal"
            />
            <button
              type="button"
              onClick={() => setDate((d) => shiftDate(d, 1))}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Hari berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDate(getTodayWib())}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Hari Ini
          </button>

          {/* Filters */}
          <select
            value={minCapacity}
            onChange={(e) => setMinCapacity(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            aria-label="Filter kapasitas minimum"
          >
            <option value={0}>Semua kapasitas</option>
            <option value={4}>Min. 4 orang</option>
            <option value={6}>Min. 6 orang</option>
            <option value={10}>Min. 10 orang</option>
          </select>

          <select
            value={selectedFacility}
            onChange={(e) => setSelectedFacility(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            aria-label="Filter fasilitas"
          >
            <option value="ALL">Semua fasilitas</option>
            {allFacilities.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => loadData(date)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            title="Muat ulang jadwal"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-slate-300 bg-white" />
            Tersedia (klik untuk pesan)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs bg-blue-700" />
            Terpesan
          </span>
        </div>
        {!user && (
          <span className="text-slate-500">
            Masuk terlebih dahulu untuk membuat pemesanan ruangan.
          </span>
        )}
      </div>

      {/* Error state */}
      {fetchError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {fetchError}
        </div>
      )}

      {/* Timeline Board */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="min-w-[860px]">
          {/* Header Row */}
          <div className="grid grid-cols-[240px_1fr] border-b border-slate-200 bg-slate-50">
            <div className="px-4 py-3 text-xs font-semibold text-slate-600">
              Ruangan ({filteredRooms.length})
            </div>
            <div className="grid grid-cols-10 divide-x divide-slate-200">
              {HOURS.map((h) => (
                <div
                  key={h}
                  className="px-2 py-3 text-center text-xs font-semibold text-slate-600 tabular-time"
                >
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
          </div>

          {/* Room Rows */}
          {loading && rooms.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Memuat jadwal ruangan...
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada ruangan yang cocok dengan filter saat ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredRooms.map((room) => {
                const roomBookings = bookings.filter((b) => b.roomId === room.id);

                return (
                  <div
                    key={room.id}
                    className="grid grid-cols-[240px_1fr] items-stretch"
                  >
                    {/* Room Metadata Cell */}
                    <div className="flex flex-col justify-between border-r border-slate-200 bg-white px-4 py-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-semibold text-slate-900">{room.name}</h2>
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700 tabular-time">
                            <Users className="h-3 w-3" />
                            {room.capacity}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{room.location}</span>
                        </p>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {room.facilities.slice(0, 3).map((fac) => (
                          <span
                            key={fac}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                          >
                            {fac}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Hourly Grid + Positioned Bookings */}
                    <div className="relative grid grid-cols-10 divide-x divide-slate-100 bg-white">
                      {HOURS.map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => openBookingModal(room, h)}
                          className="group flex h-24 items-center justify-center transition-colors hover:bg-blue-50/70 focus:bg-blue-50 focus:outline-none"
                          title={`Pesan ${room.name} mulai ${String(h).padStart(2, "0")}:00 WIB`}
                        >
                          <Plus className="h-4 w-4 text-blue-600 opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ))}

                      {/* Rendered Bookings Overlay */}
                      {roomBookings.map((b) => {
                        const startMin = Math.max(
                          toWibMinutes(b.startTime) - START_MINUTE_OF_DAY,
                          0
                        );
                        const endMin = Math.min(
                          toWibMinutes(b.endTime) - START_MINUTE_OF_DAY,
                          TOTAL_MINUTES
                        );
                        if (endMin <= startMin) return null;

                        const leftPct = (startMin / TOTAL_MINUTES) * 100;
                        const widthPct = ((endMin - startMin) / TOTAL_MINUTES) * 100;
                        const isMine = user?.id === b.userId;

                        return (
                          <div
                            key={b.id}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            className={`pointer-events-auto absolute top-2 bottom-2 z-10 overflow-hidden rounded-lg border px-2.5 py-1.5 text-left shadow-xs ${
                              isMine
                                ? "border-emerald-700 bg-emerald-700 text-white"
                                : "border-blue-800 bg-blue-700 text-white"
                            }`}
                            title={`${b.title} (${formatWibClock(b.startTime)}–${formatWibClock(
                              b.endTime
                            )} WIB) oleh ${b.user.name}`}
                          >
                            <p className="truncate text-xs font-semibold leading-snug">
                              {b.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-white/85 tabular-time">
                              {formatWibClock(b.startTime)}–{formatWibClock(b.endTime)} ·{" "}
                              {b.user.name}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {modalState && (
        <BookingModal
          room={modalState.room}
          date={date}
          initialStartHour={modalState.startHour}
          initialEndHour={modalState.endHour}
          onClose={() => setModalState(null)}
          onCreated={() => {
            setModalState(null);
            loadData(date);
          }}
        />
      )}
    </section>
  );
}
