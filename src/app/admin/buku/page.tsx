"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  BookOpen,
  Tags,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { bookSchema, categorySchema, formatZodErrors } from "@/lib/validators";

interface Category {
  id: number;
  name: string;
  description: string | null;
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
  description: string | null;
}

const emptyBookForm = {
  category_id: "",
  isbn: "",
  title: "",
  author: "",
  publisher: "",
  publish_year: String(new Date().getFullYear()),
  stock_total: "1",
  shelf_location: "",
  description: "",
};

export default function AdminBukuPage() {
  const [tab, setTab] = useState<"books" | "categories">("books");
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Book Modal State
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<number | null>(null);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [bookErrors, setBookErrors] = useState<Record<string, string>>({});
  const [savingBook, setSavingBook] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catErrors, setCatErrors] = useState<Record<string, string>>({});
  const [savingCat, setSavingCat] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        fetch("/api/books"),
        fetch("/api/categories"),
      ]);
      const bData = await bRes.json();
      const cData = await cRes.json();
      setBooks(bData.books || []);
      setCategories(cData.categories || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openNewBookModal() {
    setEditingBookId(null);
    setBookForm({
      ...emptyBookForm,
      category_id: categories[0] ? String(categories[0].id) : "",
    });
    setBookErrors({});
    setBookModalOpen(true);
  }

  function openEditBookModal(book: Book) {
    setEditingBookId(book.id);
    setBookForm({
      category_id: String(book.category_id),
      isbn: book.isbn || "",
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      publish_year: String(book.publish_year),
      stock_total: String(book.stock_total),
      shelf_location: book.shelf_location || "",
      description: book.description || "",
    });
    setBookErrors({});
    setBookModalOpen(true);
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault();
    setBookErrors({});
    const parsed = bookSchema.safeParse(bookForm);
    if (!parsed.success) {
      setBookErrors(formatZodErrors(parsed.error));
      return;
    }

    setSavingBook(true);
    try {
      const url = editingBookId
        ? `/api/books/${editingBookId}`
        : "/api/books";
      const method = editingBookId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors) setBookErrors(data.errors);
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan buku",
        });
        return;
      }

      setBookModalOpen(false);
      setFeedback({ type: "success", text: data.message });
      await loadAll();
    } finally {
      setSavingBook(false);
    }
  }

  async function handleDeleteBook(book: Book) {
    if (!confirm(`Hapus buku "${book.title}"?`)) return;
    const res = await fetch(`/api/books/${book.id}`, { method: "DELETE" });
    const data = await res.json();
    setFeedback({
      type: res.ok ? "success" : "error",
      text: data.message,
    });
    if (res.ok) await loadAll();
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatErrors({});
    const parsed = categorySchema.safeParse({
      name: catName,
      description: catDesc,
    });
    if (!parsed.success) {
      setCatErrors(formatZodErrors(parsed.error));
      return;
    }

    setSavingCat(true);
    try {
      const url = editingCatId
        ? `/api/categories/${editingCatId}`
        : "/api/categories";
      const method = editingCatId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setCatErrors(data.errors);
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan kategori",
        });
        return;
      }
      setCatName("");
      setCatDesc("");
      setEditingCatId(null);
      setFeedback({ type: "success", text: data.message });
      await loadAll();
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(cat: Category) {
    if (!confirm(`Hapus kategori "${cat.name}"?`)) return;
    const res = await fetch(`/api/categories/${cat.id}`, { method: "DELETE" });
    const data = await res.json();
    setFeedback({
      type: res.ok ? "success" : "error",
      text: data.message,
    });
    if (res.ok) await loadAll();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Manajemen Buku &amp; Kategori
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tambah, ubah, atau hapus data master koleksi buku dan kategori.
          </p>
        </div>
        {tab === "books" && (
          <button
            onClick={openNewBookModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Buku Baru
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("books")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold cursor-pointer ${
            tab === "books"
              ? "border-blue-700 text-blue-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Daftar Buku ({books.length})
        </button>
        <button
          onClick={() => setTab("categories")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold cursor-pointer ${
            tab === "categories"
              ? "border-blue-700 text-blue-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Tags className="h-4 w-4" />
          Kategori ({categories.length})
        </button>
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
        <div className="mt-8 text-sm text-slate-500">Memuat data...</div>
      ) : tab === "books" ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Judul &amp; Penulis</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Penerbit &amp; Tahun</th>
                  <th className="px-4 py-3.5">Stok</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {book.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {book.author} {book.isbn ? `• ISBN: ${book.isbn}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {book.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {book.publisher} ({book.publish_year})
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {book.stock_available} / {book.stock_total}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => openEditBookModal(book)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteBook(book)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Form Kategori */}
          <form
            onSubmit={handleSaveCategory}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              {editingCatId ? "Edit Kategori" : "Tambah Kategori Baru"}
            </h2>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Nama Kategori
              </label>
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Contoh: Teknik Elektro"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {catErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{catErrors.name}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Deskripsi (Opsional)
              </label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingCat}
                className="flex-1 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                {savingCat
                  ? "Menyimpan..."
                  : editingCatId
                  ? "Simpan Perubahan"
                  : "Tambah Kategori"}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName("");
                    setCatDesc("");
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          {/* Daftar Kategori */}
          <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Nama Kategori</th>
                  <th className="px-4 py-3.5">Jumlah Buku</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {cat.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {cat.description || "-"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 font-medium">
                      {cat.book_count} buku
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatName(cat.name);
                          setCatDesc(cat.description || "");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Buku */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingBookId ? "Edit Data Buku" : "Tambah Buku Baru"}
              </h2>
              <button
                onClick={() => setBookModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Judul Buku
                  </label>
                  <input
                    type="text"
                    value={bookForm.title}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, title: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.title && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Kategori
                  </label>
                  <select
                    value={bookForm.category_id}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, category_id: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {bookErrors.category_id && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.category_id}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    ISBN (Opsional)
                  </label>
                  <input
                    type="text"
                    value={bookForm.isbn}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isbn: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.isbn && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.isbn}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Penulis
                  </label>
                  <input
                    type="text"
                    value={bookForm.author}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, author: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.author && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.author}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Penerbit
                  </label>
                  <input
                    type="text"
                    value={bookForm.publisher}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, publisher: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.publisher && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.publisher}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Tahun Terbit
                  </label>
                  <input
                    type="number"
                    value={bookForm.publish_year}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, publish_year: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.publish_year && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.publish_year}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Jumlah Stok (Eksemplar)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bookForm.stock_total}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, stock_total: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {bookErrors.stock_total && (
                    <p className="mt-1 text-xs text-rose-600">
                      {bookErrors.stock_total}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Lokasi Rak (Opsional)
                  </label>
                  <input
                    type="text"
                    value={bookForm.shelf_location}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        shelf_location: e.target.value,
                      })
                    }
                    placeholder="Contoh: Rak A-02"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Deskripsi Singkat (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={bookForm.description}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, description: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {savingBook ? "Menyimpan..." : "Simpan Buku"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
