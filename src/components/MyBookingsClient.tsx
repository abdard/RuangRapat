"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin, XCircle } from "lucide-react";

interface MyBooking {
  id: string;
  title: string;
  notes: string | null;
  startTime: string;
  endTime: string;
  status: "CONFIRMED" | "CANCELLED";
  room: { id: string; name: string; location: string; capacity: number };
}

function formatWibDate(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function formatWibTime(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return `${String(shifted.getUTCHours()).padStart(2, "0")}:${String(
    shifted.getUTCMinutes()
  ).padStart(2, "0")}`;
}

export function MyBookingsClient() {
  const [bookings, setBookings] = useState<MyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings?mine=true");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat daftar booking");
        return;
      }
      setBookings(json.data ?? []);
    } catch {
      setError("Koneksi gagal saat memuat booking.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(id: string) {
    setCancellingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${id}/cancel`, { method: "PATCH" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal membatalkan booking");
        return;
      }
      await loadBookings();
    } catch {
      setError("Koneksi gagal saat membatalkan booking.");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Booking Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daftar rapat yang kamu pesan. Batalkan jadwal yang tidak jadi dipakai agar ruangan kembali tersedia.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Pesan Ruangan Baru
        </Link>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 text-center text-sm text-slate-500">
          Memuat riwayat booking...
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            Belum ada booking ruangan.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Buka jadwal harian untuk memesan ruang rapat pertama kamu.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Lihat Jadwal Ruangan
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {bookings.map((b) => {
            const isPast = new Date(b.endTime).getTime() < Date.now();
            const canCancel = b.status === "CONFIRMED" && !isPast;

            return (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-slate-900">{b.title}</h2>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        b.status === "CONFIRMED"
                          ? isPast
                            ? "bg-slate-100 text-slate-600"
                            : "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {b.status === "CANCELLED"
                        ? "Dibatalkan"
                        : isPast
                        ? "Selesai"
                        : "Terkonfirmasi"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {b.room.name} ({b.room.location})
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-time">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatWibDate(b.startTime)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-time">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatWibTime(b.startTime)}–{formatWibTime(b.endTime)} WIB
                    </span>
                  </div>

                  {b.notes && (
                    <p className="pt-1 text-xs text-slate-500">{b.notes}</p>
                  )}
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === b.id}
                    onClick={() => handleCancel(b.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === b.id ? "Membatalkan..." : "Batalkan Booking"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
