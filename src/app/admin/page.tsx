"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Download,
  Library,
  ClipboardList,
} from "lucide-react";
import { formatDateID, formatRupiah } from "@/lib/fine";

interface DashboardStats {
  totalBooks: number;
  totalAvailableStock: number;
  totalMembers: number;
  pendingRequests: number;
  activeBorrowings: number;
  collectedFines: number;
}

interface OverdueAlert {
  id: number;
  user_name: string;
  book_title: string;
  due_date: string;
  estimated_fine: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [overdueAlerts, setOverdueAlerts] = useState<OverdueAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Gagal memuat dashboard");
        setStats(data.stats);
        setOverdueAlerts(data.overdueAlerts || []);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
        Memuat dashboard admin...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Gagal memuat data"}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Total Judul Buku",
      value: stats.totalBooks,
      icon: BookOpen,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Eksemplar Tersedia",
      value: stats.totalAvailableStock,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Anggota Terdaftar",
      value: stats.totalMembers,
      icon: Users,
      color: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Menunggu Verifikasi",
      value: stats.pendingRequests,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
    },
    {
      label: "Sedang Dipinjam",
      value: stats.activeBorrowings,
      icon: ClipboardList,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Total Denda Tercatat",
      value: formatRupiah(stats.collectedFines),
      icon: Wallet,
      color: "bg-rose-50 text-rose-700",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard Admin / Petugas
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan koleksi buku, sirkulasi peminjaman, dan keterlambatan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/buku"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Library className="h-4 w-4 text-blue-700" />
            Kelola Buku &amp; Kategori
          </Link>
          <Link
            href="/admin/transaksi"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <ClipboardList className="h-4 w-4" />
            Verifikasi Transaksi
          </Link>
          <a
            href="/api/borrowings/export"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </a>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Overdue Alerts */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Peminjaman Melewati Jatuh Tempo
            </h2>
          </div>
          <Link
            href="/admin/transaksi?status=borrowed"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            Lihat Semua
          </Link>
        </div>

        {overdueAlerts.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Tidak ada peminjaman yang terlambat saat ini.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Anggota</th>
                  <th className="px-4 py-3">Judul Buku</th>
                  <th className="px-4 py-3">Jatuh Tempo</th>
                  <th className="px-4 py-3 text-right">Estimasi Denda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdueAlerts.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.user_name}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.book_title}
                    </td>
                    <td className="px-4 py-3 text-rose-700 font-medium">
                      {formatDateID(item.due_date)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">
                      {formatRupiah(item.estimated_fine)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
