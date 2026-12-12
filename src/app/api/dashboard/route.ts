import { NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateFine } from "@/lib/fine";

interface CountRow extends RowDataPacket {
  total: number;
}

interface OverdueRow extends RowDataPacket {
  id: number;
  user_name: string;
  book_title: string;
  due_date: string;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    const [
      booksCount,
      stockSum,
      membersCount,
      pendingCount,
      borrowedCount,
      finesSum,
      overdueRows,
    ] = await Promise.all([
      query<CountRow[]>("SELECT COUNT(*) AS total FROM books"),
      query<CountRow[]>("SELECT COALESCE(SUM(stock_available), 0) AS total FROM books"),
      query<CountRow[]>("SELECT COUNT(*) AS total FROM users WHERE role = 'member'"),
      query<CountRow[]>("SELECT COUNT(*) AS total FROM borrowings WHERE status = 'pending'"),
      query<CountRow[]>("SELECT COUNT(*) AS total FROM borrowings WHERE status = 'borrowed'"),
      query<CountRow[]>("SELECT COALESCE(SUM(fine_amount), 0) AS total FROM borrowings"),
      query<OverdueRow[]>(
        `SELECT br.id, u.name AS user_name, b.title AS book_title, br.due_date
         FROM borrowings br
         INNER JOIN users u ON u.id = br.user_id
         INNER JOIN books b ON b.id = br.book_id
         WHERE br.status = 'borrowed' AND br.due_date < CURDATE()
         ORDER BY br.due_date ASC
         LIMIT 5`
      ),
    ]);

    const overdueAlerts = overdueRows.map((row) => ({
      ...row,
      estimated_fine: calculateFine(row.due_date),
    }));

    return NextResponse.json({
      stats: {
        totalBooks: Number(booksCount[0]?.total || 0),
        totalAvailableStock: Number(stockSum[0]?.total || 0),
        totalMembers: Number(membersCount[0]?.total || 0),
        pendingRequests: Number(pendingCount[0]?.total || 0),
        activeBorrowings: Number(borrowedCount[0]?.total || 0),
        collectedFines: Number(finesSum[0]?.total || 0),
      },
      overdueAlerts,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { message: "Gagal memuat statistik dashboard" },
      { status: 500 }
    );
  }
}
