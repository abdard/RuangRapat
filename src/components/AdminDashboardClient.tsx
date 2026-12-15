"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Power, XCircle, AlertCircle } from "lucide-react";
import type { RoomItem } from "./BookingModal";

interface AdminBooking {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  status: "CONFIRMED" | "CANCELLED";
  room: { name: string };
  user: { name: string; email: string };
}

function formatWibDateTime(startIso: string, endIso: string): string {
  const s = new Date(new Date(startIso).getTime() + 7 * 60 * 60 * 1000);
  const e = new Date(new Date(endIso).getTime() + 7 * 60 * 60 * 1000);
  const date = s.toISOString().slice(0, 10);
  const st = `${String(s.getUTCHours()).padStart(2, "0")}:${String(s.getUTCMinutes()).padStart(2, "0")}`;
  const et = `${String(e.getUTCHours()).padStart(2, "0")}:${String(e.getUTCMinutes()).padStart(2, "0")}`;
  return `${date} · ${st}–${et} WIB`;
}

export function AdminDashboardClient() {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState("8");
  const [facilitiesText, setFacilitiesText] = useState("Proyektor, Whiteboard");
  const [savingRoom, setSavingRoom] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roomsRes, bookingsRes] = await Promise.all([
        fetch("/api/rooms?includeInactive=true"),
        fetch("/api/bookings?all=true"),
      ]);
      const roomsJson = await roomsRes.json();
      const bookingsJson = await bookingsRes.json();
      if (!roomsRes.ok || !bookingsRes.ok) {
        setError(roomsJson.error || bookingsJson.error || "Gagal memuat data admin");
        return;
      }
      setRooms(roomsJson.data ?? []);
      setBookings(bookingsJson.data ?? []);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleAddRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavingRoom(true);
    try {
      const facilities = facilitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location,
          capacity: Number(capacity),
          facilities,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menambah ruangan");
        return;
      }
      setName("");
      setLocation("");
      setCapacity("8");
      setFacilitiesText("Proyektor, Whiteboard");
      await loadAll();
    } catch {
      setError("Koneksi gagal saat menambah ruangan.");
    } finally {
      setSavingRoom(false);
    }
  }

  async function toggleRoomActive(room: RoomItem) {
    setError(null);
    const res = await fetch(`/api/rooms/${room.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !room.isActive }),
    });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error || "Gagal mengubah status ruangan");
      return;
    }
    await loadAll();
  }

  async function handleAdminCancel(bookingId: string) {
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/cancel`, { method: "PATCH" });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error || "Gagal membatalkan booking");
      return;
    }
    await loadAll();
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Panel Admin
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola daftar ruang rapat dan pantau seluruh jadwal pemesanan kantor.
        </p>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Room Form */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handleAddRoom}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Tambah Ruangan Baru
            </h2>

            <div>
              <label htmlFor="room-name" className="block text-xs font-semibold text-slate-700">
                Nama ruangan
              </label>
              <input
                id="room-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ruang Tambora"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="room-location" className="block text-xs font-semibold text-slate-700">
                Lokasi
              </label>
              <input
                id="room-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Lantai 4 · Selatan"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="room-capacity" className="block text-xs font-semibold text-slate-700">
                Kapasitas (orang)
              </label>
              <input
                id="room-capacity"
                type="number"
                min={2}
                max={200}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-time focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="room-facilities" className="block text-xs font-semibold text-slate-700">
                Fasilitas (pisahkan dengan koma)
              </label>
              <input
                id="room-facilities"
                type="text"
                value={facilitiesText}
                onChange={(e) => setFacilitiesText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingRoom}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {savingRoom ? "Menyimpan..." : "Simpan Ruangan"}
            </button>
          </form>
        </div>

        {/* Rooms & Bookings Tables */}
        <div className="space-y-6 lg:col-span-8">
          {/* Room Inventory */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Daftar Ruangan ({rooms.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {loading && rooms.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">Memuat ruangan...</p>
              ) : (
                rooms.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{r.name}</span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            r.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {r.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {r.location} · {r.capacity} orang · {r.facilities.join(", ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleRoomActive(r)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {r.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* All Bookings Oversight */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Seluruh Pemesanan Terbaru ({bookings.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">Belum ada data pemesanan.</p>
              ) : (
                bookings.map((b) => {
                  const isPast = new Date(b.endTime).getTime() < Date.now();
                  const canCancel = b.status === "CONFIRMED" && !isPast;

                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{b.title}</span>
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                              b.status === "CANCELLED"
                                ? "bg-red-50 text-red-700"
                                : isPast
                                ? "bg-slate-100 text-slate-600"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {b.status === "CANCELLED"
                              ? "Dibatalkan"
                              : isPast
                              ? "Selesai"
                              : "Terkonfirmasi"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 tabular-time">
                          {b.room.name} · {formatWibDateTime(b.startTime, b.endTime)} ·{" "}
                          {b.user.name}
                        </p>
                      </div>
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleAdminCancel(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Batalkan
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
