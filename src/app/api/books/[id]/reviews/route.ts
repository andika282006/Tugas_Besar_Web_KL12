import { NextRequest, NextResponse } from "next/server";
import { execute } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { formatZodErrors, reviewSchema } from "@/lib/validators";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { message: "Silakan login untuk memberikan ulasan" },
        { status: 401 }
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
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Ulasan tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    await execute(
      `INSERT INTO reviews (user_id, book_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [session.userId, bookId, parsed.data.rating, parsed.data.comment || null]
    );

    return NextResponse.json({ message: "Ulasan berhasil disimpan" });
  } catch (error) {
    console.error("POST /api/books/[id]/reviews error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan ulasan" },
      { status: 500 }
    );
  }
}
