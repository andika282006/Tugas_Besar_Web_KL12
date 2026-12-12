import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "perpustakaan_session";

export type UserRole = "admin" | "member";
export type MemberType = "mahasiswa" | "dosen" | "petugas";

export interface SessionPayload {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  memberType: MemberType;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "rahasia-perpustakaan-kampus-super-aman-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      (payload.role !== "admin" && payload.role !== "member")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      name: String(payload.name || ""),
      email: payload.email,
      role: payload.role,
      memberType: (payload.memberType as MemberType) || "mahasiswa",
    };
  } catch {
    return null;
  }
}
