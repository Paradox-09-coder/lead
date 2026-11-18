import { cookies } from "next/headers";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { THEME_COOKIE, DEFAULT_THEME, isTheme } from "@/lib/theme";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;
  const themeValue = cookieStore.get(THEME_COOKIE)?.value;
  const theme = isTheme(themeValue) ? themeValue : DEFAULT_THEME;

  return (
    <DashboardShell
      user={{ fullName: session?.fullName, email: session?.email }}
      theme={theme}
      isAdmin={session?.role === "admin"}
    >
      {children}
    </DashboardShell>
  );
}
