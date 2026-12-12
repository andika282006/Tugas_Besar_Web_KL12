import type { Metadata } from "next";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Sistem Peminjaman Perpustakaan Kampus",
  description:
    "Aplikasi pengelolaan koleksi buku fisik, sirkulasi peminjaman, pengembalian, dan perhitungan denda otomatis perpustakaan kampus.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-gradient-to-br from-sky-100 via-cyan-100 to-blue-200 bg-fixed text-slate-900 antialiased">
        <Navbar session={session} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-7xl px-4">
            Sistem Peminjaman Perpustakaan Kampus &bull; Next.js App Router &amp;
            MySQL
          </div>
        </footer>
      </body>
    </html>
  );
}
