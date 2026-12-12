"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { History, AlertTriangle, BookOpen } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateID, formatRupiah } from "@/lib/fine";

interface BorrowingItem {
  id: number;
  book_id: number;
  book_title: string;
  book_author: string;
  category_name: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "rejected";
  fine_amount: number;
  late_days: number;
  estimated_fine: number;
  days_until_due: number | null;
  notes: string | null;
}

export default function RiwayatAnggotaPage() {
  const [borrowings, setBorrowings] = useState<BorrowingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistory() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        const res = await fetch(`/api/borrowings?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Gagal memuat riwayat");
        setBorrowings(data.borrowings || []);
      } catch (err) {
        setError((err as Error).message || "Terjadi kesalahan");
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, [statusFilter]);

  const reminders = borrowings.filter(
    (b) =>
      b.status === "borrowed" &&
      b.days_until_due !== null &&
      b.days_until_due <= 2
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Riwayat Peminjaman Saya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau status pengajuan, tanggal jatuh tempo, dan denda
            keterlambatan.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Menunggu Verifikasi</option>
          <option value="borrowed">Sedang Dipinjam</option>
          <option value="returned">Dikembalikan</option>
          <option value="rejected">Ditolak</option>
        </select>
      </div>

      {/* Pengingat Jatuh Tempo */}
      {reminders.length > 0 && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold">
                Pengingat Jatuh Tempo ({reminders.length} buku)
              </h2>
              <ul className="mt-1.5 space-y-1 text-xs sm:text-sm">
                {reminders.map((r) => (
                  <li key={r.id}>
                    <strong>{r.book_title}</strong> —{" "}
                    {r.late_days > 0 ? (
                      <span className="font-semibold text-rose-700">
                        Terlambat {r.late_days} hari (estimasi denda{" "}
                        {formatRupiah(r.estimated_fine)})
                      </span>
                    ) : r.days_until_due === 0 ? (
                      <span className="font-semibold text-amber-800">
                        Jatuh tempo hari ini!
                      </span>
                    ) : (
                      <span>
                        Jatuh tempo dalam {r.days_until_due} hari (
                        {formatDateID(r.due_date)})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat riwayat peminjaman...
        </div>
      ) : borrowings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <History className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            Belum ada riwayat peminjaman
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Jelajahi katalog untuk mengajukan peminjaman buku pertama Anda.
          </p>
          <Link
            href="/katalog"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <BookOpen className="h-4 w-4" />
            Buka Katalog Buku
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Buku</th>
                  <th className="px-4 py-3.5">Tgl Pinjam</th>
                  <th className="px-4 py-3.5">Jatuh Tempo</th>
                  <th className="px-4 py-3.5">Tgl Kembali</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Denda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {borrowings.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/katalog/${item.book_id}`}
                        className="font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {item.book_title}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {item.book_author} &bull; {item.category_name}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatDateID(item.borrow_date)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatDateID(item.due_date)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatDateID(item.return_date)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        status={item.status}
                        lateDays={item.late_days}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap">
                      {item.estimated_fine > 0 ? (
                        <span className="text-rose-700">
                          {formatRupiah(item.estimated_fine)}
                        </span>
                      ) : (
                        <span className="text-slate-400">Rp 0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
