import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { categorySchema, formatZodErrors } from "@/lib/validators";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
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
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { message: "ID kategori tidak valid" },
        { status: 400 }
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

    const duplicate = await query<RowDataPacket[]>(
      "SELECT id FROM categories WHERE (name = ? OR slug = ?) AND id <> ? LIMIT 1",
      [name, slug, categoryId]
    );
    if (duplicate.length > 0) {
      return NextResponse.json(
        {
          message: "Nama kategori sudah digunakan",
          errors: { name: "Nama kategori ini sudah digunakan" },
        },
        { status: 409 }
      );
    }

    const result = await execute(
      "UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?",
      [name, slug, description || null, categoryId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Kategori tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Kategori berhasil diperbarui" });
  } catch (error) {
    console.error("PUT /api/categories/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui kategori" },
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
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { message: "ID kategori tidak valid" },
        { status: 400 }
      );
    }

    const booksInCategory = await query<RowDataPacket[]>(
      "SELECT id FROM books WHERE category_id = ? LIMIT 1",
      [categoryId]
    );
    if (booksInCategory.length > 0) {
      return NextResponse.json(
        {
          message:
            "Kategori tidak dapat dihapus karena masih memiliki buku terkait",
        },
        { status: 409 }
      );
    }

    const result = await execute("DELETE FROM categories WHERE id = ?", [
      categoryId,
    ]);
    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Kategori tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Kategori berhasil dihapus" });
  } catch (error) {
    console.error("DELETE /api/categories/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal menghapus kategori" },
      { status: 500 }
    );
  }
}
