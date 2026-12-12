"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  X,
  RotateCcw,
  Search,
  Download,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateID, formatRupiah } from "@/lib/fine";

interface AdminBorrowing {
  id: number;
  user_name: string;
  user_email: string;
  member_type: string;
  nim_nip: string | null;
  book_title: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "rejected";
  fine_amount: number;
  late_days: number;
  estimated_fine: number;
}

function TransaksiContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";

  const [borrowings, setBorrowings] = useState<AdminBorrowing[]>([]);
  const [status, setStatus] = useState(initialStatus);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadBorrowings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/borrowings?${params.toString()}`);
      const data = await res.json();
      setBorrowings(data.borrowings || []);
    } finally {
      setLoading(false);
    }
  }, [status, q]);

  useEffect(() => {
    const timer = setTimeout(loadBorrowings, 200);
    return () => clearTimeout(timer);
  }, [loadBorrowings]);

  async function handleAction(
    id: number,
    action: "approve" | "reject" | "return",
    confirmText: string
  ) {
    if (!confirm(confirmText)) return;
    setProcessingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/borrowings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "success" : "error",
        text: data.message || "Proses selesai",
      });
      if (res.ok) await loadBorrowings();
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Transaksi Peminjaman &amp; Pengembalian
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verifikasi pengajuan peminjaman dan catat pengembalian dengan
            perhitungan denda otomatis.
          </p>
        </div>

        <a
          href="/api/borrowings/export"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 w-fit"
        >
          <Download className="h-4 w-4" />
          Ekspor Laporan CSV
        </a>
      </div>

      {/* Filter */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama anggota, NIM/NIP, atau judul buku..."
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Menunggu Verifikasi</option>
          <option value="borrowed">Sedang Dipinjam</option>
          <option value="returned">Dikembalikan</option>
          <option value="rejected">Ditolak</option>
        </select>
      </div>

      {feedback && (
        <div
          className={`mt-5 flex items-center justify-between rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {feedback.text}
          </span>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat transaksi...
        </div>
      ) : borrowings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada transaksi yang sesuai dengan filter.
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Anggota</th>
                  <th className="px-4 py-3.5">Buku</th>
                  <th className="px-4 py-3.5">Tgl Pinjam / Tempo</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Denda</th>
                  <th className="px-4 py-3.5 text-right">Aksi Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {borrowings.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {item.user_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.member_type.toUpperCase()}{" "}
                        {item.nim_nip ? `• ${item.nim_nip}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {item.book_title}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      <div>Pinjam: {formatDateID(item.borrow_date)}</div>
                      <div>Tempo: {formatDateID(item.due_date)}</div>
                      {item.return_date && (
                        <div>Kembali: {formatDateID(item.return_date)}</div>
                      )}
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
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      {item.status === "pending" && (
                        <>
                          <button
                            disabled={processingId === item.id}
                            onClick={() =>
                              handleAction(
                                item.id,
                                "approve",
                                `Konfirmasi peminjaman "${item.book_title}" oleh ${item.user_name}?`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Setujui
                          </button>
                          <button
                            disabled={processingId === item.id}
                            onClick={() =>
                              handleAction(
                                item.id,
                                "reject",
                                `Tolak pengajuan peminjaman "${item.book_title}"?`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            Tolak
                          </button>
                        </>
                      )}

                      {item.status === "borrowed" && (
                        <button
                          disabled={processingId === item.id}
                          onClick={() =>
                            handleAction(
                              item.id,
                              "return",
                              item.estimated_fine > 0
                                ? `Catat pengembalian "${item.book_title}" dengan denda ${formatRupiah(
                                    item.estimated_fine
                                  )}?`
                                : `Catat pengembalian "${item.book_title}"?`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Catat Kembali
                        </button>
                      )}

                      {(item.status === "returned" ||
                        item.status === "rejected") && (
                        <span className="text-xs text-slate-400">Selesai</span>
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

export default function AdminTransaksiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Memuat transaksi...
        </div>
      }
    >
      <TransaksiContent />
    </Suspense>
  );
}
