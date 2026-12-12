import { NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateFine } from "@/lib/fine";

interface ExportRow extends RowDataPacket {
  id: number;
  user_name: string;
  nim_nip: string | null;
  member_type: string;
  book_title: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: string;
  fine_amount: number;
}

function escapeCsv(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    const rows = await query<ExportRow[]>(
      `SELECT br.id, u.name AS user_name, u.nim_nip, u.member_type,
              b.title AS book_title, br.borrow_date, br.due_date,
              br.return_date, br.status, br.fine_amount
       FROM borrowings br
       INNER JOIN users u ON u.id = br.user_id
       INNER JOIN books b ON b.id = br.book_id
       ORDER BY br.created_at DESC`
    );

    const header = [
      "ID",
      "Nama Anggota",
      "NIM/NIP",
      "Tipe Anggota",
      "Judul Buku",
      "Tanggal Pinjam",
      "Jatuh Tempo",
      "Tanggal Kembali",
      "Status",
      "Denda (Rp)",
    ];

    const lines = [header.join(",")];
    for (const r of rows) {
      const fine =
        r.status === "borrowed" ? calculateFine(r.due_date) : r.fine_amount;
      lines.push(
        [
          r.id,
          r.user_name,
          r.nim_nip || "-",
          r.member_type,
          r.book_title,
          new Date(r.borrow_date).toISOString().slice(0, 10),
          String(r.due_date).slice(0, 10),
          r.return_date ? new Date(r.return_date).toISOString().slice(0, 10) : "-",
          r.status,
          fine,
        ]
          .map(escapeCsv)
          .join(",")
      );
    }

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="laporan-peminjaman.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/borrowings/export error:", error);
    return NextResponse.json(
      { message: "Gagal mengekspor laporan CSV" },
      { status: 500 }
    );
  }
}
