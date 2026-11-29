// src/app/api/auth/verify-session/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAdminSessionToken } from "@/lib/security";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_session")?.value;

    if (!token) {
      return NextResponse.json({ authenticated: false, message: "No session token." }, { status: 401 });
    }

    const session = verifyAdminSessionToken(token);
    if (!session) {
      return NextResponse.json({ authenticated: false, message: "Invalid or expired session token." }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        username: session.username,
        institutionCode: session.institutionCode,
        role: session.role || "admin",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ authenticated: false, error: err?.message || "Internal error" }, { status: 500 });
  }
}
