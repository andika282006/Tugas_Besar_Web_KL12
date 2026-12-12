import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { bookSchema, formatZodErrors } from "@/lib/validators";

interface BookRow extends RowDataPacket {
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
  created_at: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const categoryId = searchParams.get("categoryId");
    const availableOnly = searchParams.get("availableOnly") === "true";

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (q) {
      conditions.push("(b.title LIKE ? OR b.author LIKE ? OR b.publisher LIKE ? OR b.isbn LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    if (categoryId && categoryId !== "all") {
      const catNum = Number(categoryId);
      if (Number.isInteger(catNum) && catNum > 0) {
        conditions.push("b.category_id = ?");
        params.push(catNum);
      }
    }

    if (availableOnly) {
      conditions.push("b.stock_available > 0");
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const books = await query<BookRow[]>(
      `SELECT b.id, b.category_id, c.name AS category_name, b.isbn, b.title, b.author,
              b.publisher, b.publish_year, b.stock_total, b.stock_available,
              b.shelf_location, b.description, b.cover_url, b.created_at,
              ROUND(AVG(r.rating), 1) AS avg_rating,
              COUNT(DISTINCT r.id) AS review_count
       FROM books b
       INNER JOIN categories c ON c.id = b.category_id
       LEFT JOIN reviews r ON r.book_id = b.id
       ${whereClause}
       GROUP BY b.id
       ORDER BY b.created_at DESC`,
      params
    );

    return NextResponse.json({ books });
  } catch (error) {
    console.error("GET /api/books error:", error);
    return NextResponse.json(
      { message: "Gagal memuat katalog buku" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { message: "Akses ditolak. Hanya Admin/Petugas yang dapat menambah buku." },
        { status: 403 }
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

    const categoryRows = await query<RowDataPacket[]>(
      "SELECT id FROM categories WHERE id = ? LIMIT 1",
      [data.category_id]
    );
    if (categoryRows.length === 0) {
      return NextResponse.json(
        {
          message: "Kategori tidak ditemukan",
          errors: { category_id: "Kategori yang dipilih tidak valid" },
        },
        { status: 400 }
      );
    }

    if (data.isbn) {
      const isbnDup = await query<RowDataPacket[]>(
        "SELECT id FROM books WHERE isbn = ? LIMIT 1",
        [data.isbn]
      );
      if (isbnDup.length > 0) {
        return NextResponse.json(
          {
            message: "ISBN sudah terdaftar",
            errors: { isbn: "Nomor ISBN ini sudah digunakan oleh buku lain" },
          },
          { status: 409 }
        );
      }
    }

    const result = await execute(
      `INSERT INTO books (
        category_id, isbn, title, author, publisher, publish_year,
        stock_total, stock_available, shelf_location, description, cover_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.category_id,
        data.isbn || null,
        data.title,
        data.author,
        data.publisher,
        data.publish_year,
        data.stock_total,
        data.stock_total,
        data.shelf_location || null,
        data.description || null,
        data.cover_url || null,
      ]
    );

    return NextResponse.json(
      {
        message: "Buku berhasil ditambahkan",
        id: result.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/books error:", error);
    return NextResponse.json(
      { message: "Gagal menambahkan buku" },
      { status: 500 }
    );
  }
}
