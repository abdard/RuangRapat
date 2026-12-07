"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ShieldCheck, User } from "lucide-react";
import { LogoRR } from "@/components/LogoRR";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Login gagal");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-xs">
        <div className="mb-6">
          <Link href="/" className="inline-block">
            <LogoRR size="lg" />
          </Link>
          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Masuk ke akun kamu
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola jadwal ruang rapat tanpa bentrok.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email kantor
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        {/* 1-click Demo Login for Recruiter Evaluation */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="text-xs font-medium text-slate-500">
            Akses cepat demo (tanpa daftar):
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("karyawan@ruangrapat.demo", "demo1234")}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
            >
              <User className="h-3.5 w-3.5 text-blue-700" />
              Demo Karyawan
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("admin@ruangrapat.demo", "demo1234")}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Demo Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-blue-700 hover:underline">
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
