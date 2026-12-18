import { cookies } from "next/headers";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SubscriptionBanner } from "@/components/dashboard/SubscriptionBanner";
import { ServiceLocked } from "@/components/dashboard/ServiceLocked";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { userHasServiceAccess } from "@/lib/service-access";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;
  // Clients without a running subscription see "choose a plan" instead of the service pages.
  const locked = session?.userId && session.role !== "admin" ? !(await userHasServiceAccess(session.userId)) : false;

  return (
    <DashboardShell
      user={{ fullName: session?.fullName, email: session?.email }}
      isAdmin={session?.role === "admin"}
      banner={session?.userId ? <SubscriptionBanner userId={session.userId} /> : null}
      lockedScreen={locked ? <ServiceLocked /> : null}
    >
      {children}
    </DashboardShell>
  );
}
