import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { borrowRequestSchema, formatZodErrors } from "@/lib/validators";
import { calculateFine, calculateLateDays, getDaysUntilDue } from "@/lib/fine";

interface BorrowingRow extends RowDataPacket {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  member_type: string;
  nim_nip: string | null;
  book_id: number;
  book_title: string;
  book_author: string;
  category_name: string;
  approved_by: number | null;
  approver_name: string | null;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "rejected";
  fine_amount: number;
  notes: string | null;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const q = (searchParams.get("q") || "").trim();

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (session.role !== "admin") {
      conditions.push("br.user_id = ?");
      params.push(session.userId);
    }

    if (status && status !== "all") {
      conditions.push("br.status = ?");
      params.push(status);
    }

    if (q) {
      conditions.push("(b.title LIKE ? OR u.name LIKE ? OR u.nim_nip LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const rows = await query<BorrowingRow[]>(
      `SELECT br.id, br.user_id, u.name AS user_name, u.email AS user_email,
              u.member_type, u.nim_nip,
              br.book_id, b.title AS book_title, b.author AS book_author,
              c.name AS category_name,
              br.approved_by, ap.name AS approver_name,
              br.borrow_date, br.due_date, br.return_date,
              br.status, br.fine_amount, br.notes
       FROM borrowings br
       INNER JOIN users u ON u.id = br.user_id
       INNER JOIN books b ON b.id = br.book_id
       INNER JOIN categories c ON c.id = b.category_id
       LEFT JOIN users ap ON ap.id = br.approved_by
       ${whereClause}
       ORDER BY br.created_at DESC`,
      params
    );

    const borrowings = rows.map((row) => {
      const isBorrowed = row.status === "borrowed";
      const lateDays = isBorrowed ? calculateLateDays(row.due_date) : 0;
      const estimatedFine = isBorrowed
        ? calculateFine(row.due_date)
        : row.fine_amount;
      const daysUntilDue = isBorrowed ? getDaysUntilDue(row.due_date) : null;

      return {
        ...row,
        late_days: lateDays,
        estimated_fine: estimatedFine,
        days_until_due: daysUntilDue,
      };
    });

    return NextResponse.json({ borrowings });
  } catch (error) {
    console.error("GET /api/borrowings error:", error);
    return NextResponse.json(
      { message: "Gagal memuat riwayat peminjaman" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { message: "Silakan login untuk mengajukan peminjaman" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = borrowRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Data pengajuan peminjaman tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { book_id, duration_days, notes } = parsed.data;

    const bookRows = await query<RowDataPacket[]>(
      "SELECT id, title, stock_available FROM books WHERE id = ? LIMIT 1",
      [book_id]
    );
    if (bookRows.length === 0) {
      return NextResponse.json(
        { message: "Buku tidak ditemukan" },
        { status: 404 }
      );
    }

    if (Number(bookRows[0].stock_available) <= 0) {
      return NextResponse.json(
        {
          message:
            "Stok buku sedang kosong (0 eksemplar tersedia). Tidak dapat mengajukan peminjaman.",
        },
        { status: 400 }
      );
    }

    const duplicate = await query<RowDataPacket[]>(
      `SELECT id FROM borrowings
       WHERE user_id = ? AND book_id = ? AND status IN ('pending', 'borrowed')
       LIMIT 1`,
      [session.userId, book_id]
    );
    if (duplicate.length > 0) {
      return NextResponse.json(
        {
          message:
            "Anda masih memiliki pengajuan atau peminjaman aktif untuk buku ini.",
        },
        { status: 409 }
      );
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + duration_days);
    const dueDateStr = dueDate.toISOString().slice(0, 10);

    const result = await execute(
      `INSERT INTO borrowings (user_id, book_id, borrow_date, due_date, status, notes)
       VALUES (?, ?, NOW(), ?, 'pending', ?)`,
      [session.userId, book_id, dueDateStr, notes || null]
    );

    return NextResponse.json(
      {
        message:
          "Pengajuan peminjaman berhasil dikirim. Menunggu konfirmasi Admin/Petugas.",
        id: result.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/borrowings error:", error);
    return NextResponse.json(
      { message: "Gagal mengajukan peminjaman" },
      { status: 500 }
    );
  }
}
