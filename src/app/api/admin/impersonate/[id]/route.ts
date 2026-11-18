import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { isAdminSession } from "@/lib/server-session";
import { createSessionToken, SESSION_COOKIE_NAME, sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

// Admin-only: log in AS a client's account without their password, so
// support can see exactly what they see. This swaps the current session
// cookie for the target user's — there is no original password to reveal
// (it's stored bcrypt-hashed and cannot be reversed).
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
  }

  const { id } = await params;
  await connectDB();
  const user = await User.findById(id).lean();
  if (!user) {
    return NextResponse.json({ error: "Foydalanuvchi topilmadi" }, { status: 404 });
  }

  const token = await createSessionToken({
    role: user.role,
    userId: String(user._id),
    email: user.email,
    fullName: user.fullName,
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  return response;
}
