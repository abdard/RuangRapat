import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RUANGRAPAT — Jadwal & Booking Ruang Rapat",
  description:
    "Aplikasi pemesanan ruang rapat kantor tanpa bentrok jadwal dengan manajemen ruangan dan kontrol akses berbasis peran.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen font-sans antialiased selection:bg-blue-100 selection:text-blue-950">
        {children}
      </body>
    </html>
  );
}
