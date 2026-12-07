"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, CalendarDays, ClipboardList, ShieldCheck } from "lucide-react";
import { LogoRR } from "./LogoRR";
import type { SessionUser } from "@/lib/auth";

interface NavbarProps {
  user: SessionUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navLinkClass = (href: string) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-slate-900 text-white"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg">
            <LogoRR />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            <Link href="/" className={navLinkClass("/")}>
              <CalendarDays className="h-4 w-4" />
              Jadwal Ruangan
            </Link>
            {user && (
              <Link href="/my-bookings" className={navLinkClass("/my-bookings")}>
                <ClipboardList className="h-4 w-4" />
                Booking Saya
              </Link>
            )}
            {user?.role === "ADMIN" && (
              <Link href="/admin" className={navLinkClass("/admin")}>
                <ShieldCheck className="h-4 w-4" />
                Panel Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-slate-900 leading-tight">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">
                  {user.role === "ADMIN" ? "Admin Kantor" : "Karyawan"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile quick navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
        <Link href="/" className={navLinkClass("/")}>
          Jadwal
        </Link>
        {user && (
          <Link href="/my-bookings" className={navLinkClass("/my-bookings")}>
            Booking Saya
          </Link>
        )}
        {user?.role === "ADMIN" && (
          <Link href="/admin" className={navLinkClass("/admin")}>
            Admin
          </Link>
        )}
      </div>
    </header>
  );
}
