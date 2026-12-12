import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { bookSchema, formatZodErrors } from "@/lib/validators";

interface BookDetailRow extends RowDataPacket {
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
  cover_url: string | null;
  avg_rating: number | null;
  review_count: number;
}

interface ReviewRow extends RowDataPacket {
  id: number;
  user_id: number;
  user_name: string;
  member_type: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const bookId = Number(id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return NextResponse.json(
        { message: "ID buku tidak valid" },
        { status: 400 }
      );
    }

    const rows = await query<BookDetailRow[]>(
      `SELECT b.*, c.name AS category_name,
              ROUND(AVG(r.rating), 1) AS avg_rating,
              COUNT(DISTINCT r.id) AS review_count
       FROM books b
       INNER JOIN categories c ON c.id = b.category_id
       LEFT JOIN reviews r ON r.book_id = b.id
       WHERE b.id = ?
       GROUP BY b.id
       LIMIT 1`,
      [bookId]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "Buku tidak ditemukan" },
        { status: 404 }
      );
    }

    const reviews = await query<ReviewRow[]>(
      `SELECT r.id, r.user_id, u.name AS user_name, u.member_type,
              r.rating, r.comment, r.created_at
       FROM reviews r
       INNER JOIN users u ON u.id = r.user_id
       WHERE r.book_id = ?
       ORDER BY r.created_at DESC`,
      [bookId]
    );

    return NextResponse.json({ book: rows[0], reviews });
  } catch (error) {
    console.error("GET /api/books/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memuat detail buku" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const bookId = Number(id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return NextResponse.json(
        { message: "ID buku tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Data buku tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existingRows = await query<RowDataPacket[]>(
      "SELECT id, stock_total, stock_available FROM books WHERE id = ? LIMIT 1",
      [bookId]
    );
    if (existingRows.length === 0) {
      return NextResponse.json(
        { message: "Buku tidak ditemukan" },
        { status: 404 }
      );
    }

    const activeBorrowedRows = await query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM borrowings WHERE book_id = ? AND status = 'borrowed'",
      [bookId]
    );
    const activeBorrowed = Number(activeBorrowedRows[0]?.cnt || 0);

    if (data.stock_total < activeBorrowed) {
      return NextResponse.json(
        {
          message: `Stok total tidak boleh kurang dari jumlah buku yang sedang dipinjam (${activeBorrowed} eksemplar)`,
          errors: {
            stock_total: `Minimal ${activeBorrowed} karena sedang dipinjam`,
          },
        },
        { status: 400 }
      );
    }

    if (data.isbn) {
      const isbnDup = await query<RowDataPacket[]>(
        "SELECT id FROM books WHERE isbn = ? AND id <> ? LIMIT 1",
        [data.isbn, bookId]
      );
      if (isbnDup.length > 0) {
        return NextResponse.json(
          {
            message: "ISBN sudah digunakan buku lain",
            errors: { isbn: "Nomor ISBN ini sudah digunakan oleh buku lain" },
          },
          { status: 409 }
        );
      }
    }

    const newAvailable = Math.max(0, data.stock_total - activeBorrowed);

    await execute(
      `UPDATE books SET
        category_id = ?, isbn = ?, title = ?, author = ?, publisher = ?,
        publish_year = ?, stock_total = ?, stock_available = ?,
        shelf_location = ?, description = ?, cover_url = ?
       WHERE id = ?`,
      [
        data.category_id,
        data.isbn || null,
        data.title,
        data.author,
        data.publisher,
        data.publish_year,
        data.stock_total,
        newAvailable,
        data.shelf_location || null,
        data.description || null,
        data.cover_url || null,
        bookId,
      ]
    );

    return NextResponse.json({ message: "Data buku berhasil diperbarui" });
  } catch (error) {
    console.error("PUT /api/books/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui data buku" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { message: "Akses ditolak" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const bookId = Number(id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return NextResponse.json(
        { message: "ID buku tidak valid" },
        { status: 400 }
      );
    }

    const relatedBorrowings = await query<RowDataPacket[]>(
      "SELECT id FROM borrowings WHERE book_id = ? LIMIT 1",
      [bookId]
    );
    if (relatedBorrowings.length > 0) {
      return NextResponse.json(
        {
          message:
            "Buku tidak dapat dihapus karena sudah memiliki riwayat transaksi peminjaman",
        },
        { status: 409 }
      );
    }

    const result = await execute("DELETE FROM books WHERE id = ?", [bookId]);
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Buku tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Buku berhasil dihapus" });
  } catch (error) {
    console.error("DELETE /api/books/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal menghapus buku" },
      { status: 500 }
    );
  }
}
