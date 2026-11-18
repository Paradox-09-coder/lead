import { NextRequest, NextResponse } from "next/server";
import { THEME_COOKIE, isTheme } from "@/lib/theme";

export const runtime = "nodejs";

// Sets the user's theme cookie. Called by the theme toggle button.
export async function POST(request: NextRequest) {
  const { theme } = (await request.json().catch(() => ({}))) as { theme?: string };
  if (!isTheme(theme)) {
    return NextResponse.json({ error: "invalid theme" }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true, theme });
  response.cookies.set(THEME_COOKIE, theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}
