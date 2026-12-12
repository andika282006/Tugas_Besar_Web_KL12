import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { withTransaction } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { borrowActionSchema, formatZodErrors } from "@/lib/validators";
import { calculateFine } from "@/lib/fine";

interface BorrowingLockRow extends RowDataPacket {
  id: number;
  book_id: number;
  borrow_date: string;
  due_date: string;
  status: "pending" | "borrowed" | "returned" | "rejected";
}

interface BookLockRow extends RowDataPacket {
  id: number;
  stock_total: number;
  stock_available: number;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { message: "Akses ditolak. Hanya Admin/Petugas yang dapat memproses transaksi." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const borrowingId = Number(id);
    if (!Number.isInteger(borrowingId) || borrowingId <= 0) {
      return NextResponse.json(
        { message: "ID transaksi tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = borrowActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Input aksi tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { action, notes } = parsed.data;

    const outcome = await withTransaction(async (conn) => {
      const [borrowRows] = await conn.execute<BorrowingLockRow[]>(
        "SELECT id, book_id, borrow_date, due_date, status FROM borrowings WHERE id = ? FOR UPDATE",
        [borrowingId]
      );

      if (borrowRows.length === 0) {
        return { status: 404, message: "Transaksi peminjaman tidak ditemukan" };
      }

      const borrowing = borrowRows[0];

      const [bookRows] = await conn.execute<BookLockRow[]>(
        "SELECT id, stock_total, stock_available FROM books WHERE id = ? FOR UPDATE",
        [borrowing.book_id]
      );

      if (bookRows.length === 0) {
        return { status: 404, message: "Data buku tidak ditemukan" };
      }

      const book = bookRows[0];

      if (action === "approve") {
        if (borrowing.status !== "pending") {
          return {
            status: 400,
            message: "Hanya pengajuan berstatus Menunggu yang dapat disetujui",
          };
        }
        if (book.stock_available <= 0) {
          return {
            status: 400,
            message: "Stok buku habis, tidak dapat menyetujui peminjaman",
          };
        }

        await conn.execute(
          "UPDATE books SET stock_available = stock_available - 1 WHERE id = ?",
          [book.id]
        );

        await conn.execute(
          `UPDATE borrowings
           SET status = 'borrowed',
               approved_by = ?,
               due_date = DATE_ADD(CURDATE(), INTERVAL GREATEST(1, DATEDIFF(due_date, DATE(borrow_date))) DAY),
               borrow_date = NOW(),
               notes = COALESCE(?, notes)
           WHERE id = ?`,
          [session.userId, notes || null, borrowingId]
        );

        return {
          status: 200,
          message: "Peminjaman berhasil dikonfirmasi dan stok buku dikurangi",
        };
      }

      if (action === "reject") {
        if (borrowing.status !== "pending") {
          return {
            status: 400,
            message: "Hanya pengajuan berstatus Menunggu yang dapat ditolak",
          };
        }

        await conn.execute(
          `UPDATE borrowings
           SET status = 'rejected',
               approved_by = ?,
               notes = COALESCE(?, notes)
           WHERE id = ?`,
          [session.userId, notes || null, borrowingId]
        );

        return { status: 200, message: "Pengajuan peminjaman ditolak" };
      }

      // action === "return"
      if (borrowing.status !== "borrowed") {
        return {
          status: 400,
          message: "Hanya buku yang sedang dipinjam yang dapat dikembalikan",
        };
      }

      const fineAmount = calculateFine(borrowing.due_date, new Date());

      await conn.execute(
        `UPDATE borrowings
         SET status = 'returned',
             return_date = NOW(),
             fine_amount = ?,
             notes = COALESCE(?, notes)
         WHERE id = ?`,
        [fineAmount, notes || null, borrowingId]
      );

      await conn.execute(
        "UPDATE books SET stock_available = LEAST(stock_total, stock_available + 1) WHERE id = ?",
        [book.id]
      );

      return {
        status: 200,
        message:
          fineAmount > 0
            ? `Pengembalian dicatat dengan denda keterlambatan Rp ${fineAmount.toLocaleString("id-ID")}`
            : "Pengembalian buku berhasil dicatat tanpa denda",
        fine_amount: fineAmount,
      };
    });

    return NextResponse.json(
      { message: outcome.message, fine_amount: outcome.fine_amount },
      { status: outcome.status }
    );
  } catch (error) {
    console.error("PATCH /api/borrowings/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memproses transaksi peminjaman" },
      { status: 500 }
    );
  }
}
