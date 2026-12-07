"use client";

import { useState } from "react";
import { X, AlertCircle, Clock, MapPin, Users } from "lucide-react";

export interface RoomItem {
  id: string;
  name: string;
  location: string;
  capacity: number;
  facilities: string[];
  isActive: boolean;
}

interface BookingModalProps {
  room: RoomItem;
  date: string; // YYYY-MM-DD (WIB)
  initialStartHour: string; // e.g. "09:00"
  initialEndHour: string; // e.g. "10:00"
  onClose: () => void;
  onCreated: () => void;
}

const TIME_OPTIONS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00",
];

export function BookingModal({
  room,
  date,
  initialStartHour,
  initialEndHour,
  onClose,
  onCreated,
}: BookingModalProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [startHour, setStartHour] = useState(initialStartHour);
  const [endHour, setEndHour] = useState(initialEndHour);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: room.id,
          title,
          notes,
          startTime: `${date}T${startHour}:00+07:00`,
          endTime: `${date}T${endHour}:00+07:00`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan booking");
        return;
      }
      onCreated();
    } catch {
      setError("Koneksi terputus. Coba kirim ulang.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
              Pesan {room.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {room.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                Kapasitas {room.capacity} orang
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="booking-title" className="block text-sm font-medium text-slate-700">
              Judul rapat
            </label>
            <input
              id="booking-title"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Sprint Review Mingguan"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Tanggal</label>
              <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 tabular-time">
                {date}
              </div>
            </div>
            <div>
              <label htmlFor="start-hour" className="block text-sm font-medium text-slate-700">
                Mulai (WIB)
              </label>
              <select
                id="start-hour"
                value={startHour}
                onChange={(e) => setStartHour(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-time focus:border-blue-600 focus:outline-none"
              >
                {TIME_OPTIONS.slice(0, -1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="end-hour" className="block text-sm font-medium text-slate-700">
                Selesai (WIB)
              </label>
              <select
                id="end-hour"
                value={endHour}
                onChange={(e) => setEndHour(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-time focus:border-blue-600 focus:outline-none"
              >
                {TIME_OPTIONS.slice(1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Jam operasional 08:00–18:00 WIB, durasi 30 menit hingga 4 jam.
          </p>

          <div>
            <label htmlFor="booking-notes" className="block text-sm font-medium text-slate-700">
              Catatan singkat <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id="booking-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Agenda atau kebutuhan perlengkapan tambahan"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Konfirmasi Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
