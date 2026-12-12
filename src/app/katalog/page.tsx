"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  BookOpen,
  Star,
  MapPin,
  Filter,
  ArrowRight,
} from "lucide-react";

interface Category {
  id: number;
  name: string;
  book_count: number;
}

interface Book {
  id: number;
  category_id: number;
  category_name: string;
  isbn: string | null;
  title: string;
  author: string;
  publisher: string;
  publish_year: number;
  stock_total: number;
  stock_available: number;
  shelf_location: string | null;
  avg_rating: number | null;
  review_count: number;
}

function KatalogContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState(initialQ);
  const [categoryId, setCategoryId] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadBooks() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (categoryId !== "all") params.set("categoryId", categoryId);
        if (availableOnly) params.set("availableOnly", "true");

        const res = await fetch(`/api/books?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Gagal memuat katalog");
        setBooks(data.books || []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message || "Terjadi kesalahan");
        }
      } finally {
        setLoading(false);
      }
    }
    const timer = setTimeout(loadBooks, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, categoryId, availableOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Katalog Buku Perpustakaan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cari buku berdasarkan judul, penulis, atau filter kategori yang
            tersedia.
          </p>
        </div>
        <span className="text-sm font-medium text-slate-500">
          Menampilkan {books.length} judul buku
        </span>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari judul buku, penulis, penerbit, atau ISBN..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="relative md:col-span-4">
            <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name} ({cat.book_count})
                </option>
              ))}
            </select>
          </div>

          <label className="md:col-span-2 flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Stok tersedia
          </label>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            Buku tidak ditemukan
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const isAvailable = book.stock_available > 0;
            return (
              <div
                key={book.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-block rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {book.category_name}
                    </span>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isAvailable
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {isAvailable
                        ? `Tersedia ${book.stock_available}/${book.stock_total}`
                        : "Stok Habis"}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900 line-clamp-2">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-slate-600">
                    {book.author}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {book.publisher} &bull; {book.publish_year}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {book.shelf_location || "Rak Umum"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {book.avg_rating ? `${book.avg_rating}/5` : "Belum ada"}{" "}
                      ({book.review_count})
                    </span>
                  </div>

                  <Link
                    href={`/katalog/${book.id}`}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                  >
                    Detail &amp; Pinjam
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function KatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Memuat katalog buku...
        </div>
      }
    >
      <KatalogContent />
    </Suspense>
  );
}
