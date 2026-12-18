import Link from "next/link";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { isAdminSession } from "@/lib/server-session";
import { getAdminClientsOverview } from "@/lib/admin-stats";
import { ImpersonateButton } from "@/components/dashboard/ImpersonateButton";
import { SubscriptionControl } from "@/components/dashboard/SubscriptionControl";
import { isSubscriptionActive } from "@/lib/subscription";
import { getT } from "@/i18n/server";
import { REPORT_TIMEZONE } from "@/lib/reports";

export default async function AdminClientsPage() {
  const isAdmin = await isAdminSession();
  if (!isAdmin) redirect("/dashboard");

  const { t, locale } = await getT();
  const clients = await getAdminClientsOverview();
  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString(localeTag, { timeZone: REPORT_TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{t("admin.title")}</h1>
        <p className="text-sm text-muted mt-1">{t("admin.subtitle")}</p>
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">{t("admin.colClient")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.colEmail")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.colRole")}</th>
              <th className="px-4 py-3 font-medium text-right">{t("admin.colLeads")}</th>
              <th className="px-4 py-3 font-medium text-right">{t("admin.colForms")}</th>
              <th className="px-4 py-3 font-medium text-right">{t("admin.colBitrix")}</th>
              <th className="px-4 py-3 font-medium text-right">{t("admin.colAmo")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.colJoined")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.colSubscription")}</th>
              <th className="px-4 py-3 font-medium">{t("admin.colActivate")}</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                <td className="px-4 py-3">
                  <Link href={`/dashboard/admin/${client.id}`} className="flex items-center gap-2 font-medium hover:text-primary whitespace-nowrap">
                    <span className="size-7 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
                      <Users className="size-3.5" />
                    </span>
                    {client.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted whitespace-nowrap">{client.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                      client.role === "admin" ? "bg-primary/20 text-primary" : "bg-surface-hover text-muted"
                    }`}
                  >
                    {client.role === "admin" ? t("admin.roleAdmin") : t("admin.roleUser")}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{client.leadsCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">{client.formsCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {client.bitrixCount > 0 ? client.bitrixCount : <span className="text-muted">—</span>}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {client.amoCount > 0 ? client.amoCount : <span className="text-muted">—</span>}
                </td>
                <td className="px-4 py-3 text-muted whitespace-nowrap">{formatDate(client.createdAt)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {client.role === "admin" ? (
                    <span className="text-muted">—</span>
                  ) : isSubscriptionActive(client.subscriptionEndsAt) ? (
                    <span className="text-success">
                      {t("admin.subActive")} · {formatDate(client.subscriptionEndsAt!)}
                    </span>
                  ) : (
                    <span className="text-muted">
                      {client.subscriptionEndsAt ? t("admin.subExpired") : t("admin.subNone")}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {client.role !== "admin" && (
                    <SubscriptionControl
                      userId={client.id}
                      isActive={isSubscriptionActive(client.subscriptionEndsAt)}
                      labels={{
                        m3: t("admin.months3"),
                        m6: t("admin.months6"),
                        m12: t("admin.months12"),
                        activate: t("admin.activate"),
                        deactivate: t("admin.deactivate"),
                        confirmOff: t("admin.confirmOff"),
                      }}
                    />
                  )}
                </td>
                <td className="px-4 py-3">
                  {client.role !== "admin" && (
                    <ImpersonateButton userId={client.id} label={t("admin.actionLogin")} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
