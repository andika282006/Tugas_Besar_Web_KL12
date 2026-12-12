import Link from "next/link";
import {
  BookOpen,
  Search,
  ShieldCheck,
  Clock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-700/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-100 ring-1 ring-blue-400/30">
              <BookOpen className="h-3.5 w-3.5" />
              Perpustakaan Akademik Digital
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Sistem Peminjaman Perpustakaan Kampus
            </h1>
            <p className="mt-4 text-base text-blue-100 sm:text-lg leading-relaxed">
              Kelola koleksi buku fisik, cari katalog berdasarkan judul atau
              penulis, ajukan peminjaman secara daring, dan pantau jatuh tempo
              serta denda keterlambatan secara terstruktur.
            </p>

            <form
              action="/katalog"
              method="GET"
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="q"
                  placeholder="Cari judul buku, penulis, atau ISBN..."
                  className="w-full rounded-xl bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Cari Katalog
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-blue-100">
              <Link
                href="/katalog"
                className="font-semibold underline decoration-blue-300 underline-offset-4 hover:text-white"
              >
                Jelajahi Semua Buku
              </Link>
              <span>&bull;</span>
              <Link
                href="/register"
                className="font-semibold underline decoration-blue-300 underline-offset-4 hover:text-white"
              >
                Daftar Anggota (Mahasiswa / Dosen)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Search className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Katalog &amp; Filter Kategori
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Temukan referensi kuliah dengan cepat melalui pencarian judul,
              penulis, serta filter kategori dan ketersediaan stok eksemplar.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Sirkulasi Terverifikasi
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Anggota mengajukan peminjaman dengan validasi stok otomatis, lalu
              Admin/Petugas mengonfirmasi peminjaman dan mencatat pengembalian.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Denda Otomatis &amp; Pengingat
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Perhitungan denda keterlambatan otomatis berdasarkan selisih hari
              jatuh tempo disertai pengingat masa pinjam untuk anggota.
            </p>
          </div>
        </div>

        {/* Role Summary */}
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pemisahan Hak Akses Peran
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                <strong>Admin/Petugas</strong> mengelola master buku, kategori,
                verifikasi peminjaman, pengembalian, dan ekspor laporan CSV.{" "}
                <strong>Anggota (Mahasiswa/Dosen)</strong> mencari katalog,
                mengajukan peminjaman, mengulas buku, dan memantau riwayat.
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="shrink-0 inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            Masuk ke Akun
          </Link>
        </div>
      </section>
    </div>
  );
}
