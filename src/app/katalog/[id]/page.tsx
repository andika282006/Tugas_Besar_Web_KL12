"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Star,
  Send,
} from "lucide-react";
import { formatDateID } from "@/lib/fine";

interface BookDetail {
  id: number;
  category_name: string;
  isbn: string | null;
  title: string;
  author: string;
  publisher: string;
  publish_year: number;
  stock_total: number;
  stock_available: number;
  shelf_location: string | null;
  description: string | null;
  avg_rating: number | null;
  review_count: number;
}

interface ReviewItem {
  id: number;
  user_name: string;
  member_type: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

interface UserMe {
  userId: number;
  name: string;
  role: "admin" | "member";
}

export default function BookDetailPage() {
  const params = useParams<{ id: string }>();
  const bookId = params.id;

  const [book, setBook] = useState<BookDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [user, setUser] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Borrow form
  const [durationDays, setDurationDays] = useState(7);
  const [notes, setNotes] = useState("");
  const [borrowMsg, setBorrowMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submittingBorrow, setSubmittingBorrow] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bookRes, meRes] = await Promise.all([
        fetch(`/api/books/${bookId}`),
        fetch("/api/auth/me"),
      ]);
      const bookData = await bookRes.json();
      if (!bookRes.ok) {
        throw new Error(bookData.message || "Buku tidak ditemukan");
      }
      setBook(bookData.book);
      setReviews(bookData.reviews || []);

      if (meRes.ok) {
        const meData = await meRes.json();
        setUser(meData.user || null);
      }
    } catch (err) {
      setError((err as Error).message || "Gagal memuat detail buku");
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleBorrow(e: React.FormEvent) {
    e.preventDefault();
    setBorrowMsg(null);
    setSubmittingBorrow(true);
    try {
      const res = await fetch("/api/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          book_id: Number(bookId),
          duration_days: durationDays,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBorrowMsg({
          type: "error",
          text: data.message || "Gagal mengajukan peminjaman",
        });
        return;
      }
      setBorrowMsg({ type: "success", text: data.message });
      setNotes("");
    } catch {
      setBorrowMsg({ type: "error", text: "Terjadi kesalahan koneksi" });
    } finally {
      setSubmittingBorrow(false);
    }
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewMsg("");
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/books/${bookId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewMsg(data.message || "Gagal menyimpan ulasan");
        return;
      }
      setComment("");
      setReviewMsg("Ulasan Anda berhasil disimpan!");
      await loadData();
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
        Memuat detail buku...
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
          {error || "Buku tidak ditemukan"}
        </div>
        <Link
          href="/katalog"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const isAvailable = book.stock_available > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-3">
        {/* Info Buku */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {book.category_name}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isAvailable
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {isAvailable
                ? `Tersedia ${book.stock_available} dari ${book.stock_total} eksemplar`
                : "Stok Kosong (0 tersedia)"}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
            {book.title}
          </h1>
          <p className="mt-2 text-base font-medium text-slate-700">
            Penulis: {book.author}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">Penerbit</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {book.publisher}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tahun Terbit</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {book.publish_year}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ISBN</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {book.isbn || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Lokasi Rak</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                {book.shelf_location || "Rak Umum"}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Deskripsi Buku
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {book.description || "Belum ada deskripsi untuk buku ini."}
            </p>
          </div>
        </div>

        {/* Form Pengajuan Peminjaman */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
          <div className="flex items-center gap-2 text-slate-900">
            <BookOpen className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-bold">Ajukan Peminjaman</h2>
          </div>

          {!user ? (
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <p>
                Silakan masuk menggunakan akun Anggota (Mahasiswa/Dosen) untuk
                mengajukan peminjaman buku ini.
              </p>
              <Link
                href="/login"
                className="block w-full rounded-xl bg-blue-700 px-4 py-2.5 text-center font-semibold text-white hover:bg-blue-800"
              >
                Masuk untuk Meminjam
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBorrow} className="mt-4 space-y-4">
              {borrowMsg && (
                <div
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                    borrowMsg.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {borrowMsg.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{borrowMsg.text}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Durasi Peminjaman
                </label>
                <div className="relative mt-1.5">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value={3}>3 Hari</option>
                    <option value={7}>7 Hari (Standar)</option>
                    <option value={14}>14 Hari</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Catatan (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Untuk referensi tugas mata kuliah..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={!isAvailable || submittingBorrow}
                className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
              >
                {!isAvailable
                  ? "Stok Buku Habis"
                  : submittingBorrow
                  ? "Mengirim Pengajuan..."
                  : "Ajukan Peminjaman"}
              </button>

              <p className="text-xs text-slate-500">
                Pengajuan akan diverifikasi oleh Admin/Petugas. Keterlambatan
                dikenakan denda Rp 2.000/hari.
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Ulasan & Rating Buku */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            Ulasan &amp; Rating Pembaca ({book.review_count})
          </h2>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            {book.avg_rating ? `${book.avg_rating} / 5.0` : "Belum ada rating"}
          </div>
        </div>

        {user && (
          <form
            onSubmit={handleReview}
            className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700">
                Tulis Ulasan Anda
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className="p-1 cursor-pointer"
                    aria-label={`Beri ${num} bintang`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        num <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagikan pendapat Anda tentang buku ini..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Kirim
              </button>
            </div>
            {reviewMsg && (
              <p className="text-xs font-medium text-emerald-700">{reviewMsg}</p>
            )}
          </form>
        )}

        <div className="mt-6 space-y-4">
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              Belum ada ulasan untuk buku ini.
            </p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="border-b border-slate-100 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {rev.user_name}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {rev.member_type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatDateID(rev.created_at)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= rev.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-200"
                      }`}
                    />
                  ))}
                </div>
                {rev.comment && (
                  <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
