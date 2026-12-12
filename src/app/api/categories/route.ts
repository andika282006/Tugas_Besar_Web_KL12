import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { categorySchema, formatZodErrors } from "@/lib/validators";

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  book_count: number;
  created_at: string;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET() {
  try {
    const categories = await query<CategoryRow[]>(
      `SELECT c.id, c.name, c.slug, c.description, c.created_at,
              COUNT(b.id) AS book_count
       FROM categories c
       LEFT JOIN books b ON b.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { message: "Gagal memuat daftar kategori" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { message: "Akses ditolak. Hanya Admin/Petugas yang diizinkan." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Data kategori tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { name, description } = parsed.data;
    const slug = slugify(name);

    const existing = await query<RowDataPacket[]>(
      "SELECT id FROM categories WHERE name = ? OR slug = ? LIMIT 1",
      [name, slug]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        {
          message: "Kategori sudah ada",
          errors: { name: "Nama kategori ini sudah terdaftar" },
        },
        { status: 409 }
      );
    }

    const result = await execute(
      "INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)",
      [name, slug, description || null]
    );

    return NextResponse.json(
      {
        message: "Kategori berhasil ditambahkan",
        category: { id: result.insertId, name, slug, description: description || null },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { message: "Gagal menambahkan kategori" },
      { status: 500 }
    );
  }
}
