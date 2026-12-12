import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import { createSessionCookie } from "@/lib/auth";
import { formatZodErrors, registerSchema } from "@/lib/validators";

interface ExistingUserRow extends RowDataPacket {
  id: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Data registrasi tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { name, email, password, member_type, nim_nip, phone } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await query<ExistingUserRow[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        {
          message: "Email sudah terdaftar",
          errors: { email: "Email ini sudah digunakan oleh akun lain" },
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await execute(
      `INSERT INTO users (name, email, password_hash, role, member_type, nim_nip, phone)
       VALUES (?, ?, ?, 'member', ?, ?, ?)`,
      [
        name,
        normalizedEmail,
        passwordHash,
        member_type,
        nim_nip,
        phone || null,
      ]
    );

    await createSessionCookie({
      userId: result.insertId,
      name,
      email: normalizedEmail,
      role: "member",
      memberType: member_type,
    });

    return NextResponse.json(
      {
        message: "Registrasi berhasil",
        user: {
          id: result.insertId,
          name,
          email: normalizedEmail,
          role: "member",
          memberType: member_type,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat mendaftar" },
      { status: 500 }
    );
  }
}
