import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { createSessionCookie } from "@/lib/auth";
import { formatZodErrors, loginSchema } from "@/lib/validators";
import { MemberType, UserRole } from "@/lib/jwt";

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  member_type: MemberType;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Input login tidak valid",
          errors: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const rows = await query<UserRow[]>(
      "SELECT id, name, email, password_hash, role, member_type FROM users WHERE email = ? LIMIT 1",
      [email.toLowerCase()]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "Email atau kata sandi salah" },
        { status: 401 }
      );
    }

    const user = rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return NextResponse.json(
        { message: "Email atau kata sandi salah" },
        { status: 401 }
      );
    }

    await createSessionCookie({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      memberType: user.member_type,
    });

    return NextResponse.json({
      message: "Login berhasil",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        memberType: user.member_type,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat login" },
      { status: 500 }
    );
  }
}
