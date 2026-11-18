import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, Link2, FileInput } from "lucide-react";
import { isAdminSession } from "@/lib/server-session";
import { getAdminClientDetail } from "@/lib/admin-stats";
import { ImpersonateButton } from "@/components/dashboard/ImpersonateButton";
import { getT } from "@/i18n/server";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { leadSourceKey } from "@/lib/public-lead";
import type { LeadSource } from "@/models/Lead";

export default async function AdminClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const isAdmin = await isAdminSession();
  if (!isAdmin) redirect("/dashboard");

  const { id } = await params;
  const { t, locale } = await getT();
  const detail = await getAdminClientDetail(id);
  if (!detail) notFound();

  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const formatDate = (date: Date) =>
    new Date(date).toLocaleString(localeTag, {
      timeZone: REPORT_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const statusStyles: Record<string, string> = {
    success: "bg-success/20 text-success",
    saved: "bg-success/20 text-success",
    pending: "bg-warning/20 text-warning",
    failed: "bg-danger/20 text-danger",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/dashboard/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
            <ArrowLeft className="size-4" />
            {t("admin.backToList")}
          </Link>
          <h1 className="text-xl font-semibold mt-3">{detail.user.fullName}</h1>
          <p className="text-sm text-muted mt-1">
            {detail.user.email} · {t("admin.detailSubtitle")}
          </p>
        </div>
        {detail.user.role !== "admin" && (
          <ImpersonateButton userId={detail.user.id} label={t("admin.actionLogin")} />
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: t("admin.statLeads"), value: detail.stats.total },
          { label: t("admin.statSuccess"), value: detail.stats.success },
          { label: t("admin.statFailed"), value: detail.stats.failed },
          { label: t("admin.colForms"), value: detail.stats.forms },
          { label: t("admin.statConnections"), value: detail.stats.connections },
        ].map((tile) => (
          <div key={tile.label} className="rounded-lg border border-border bg-surface p-4">
            <p className="text-xs text-muted">{tile.label}</p>
            <p className="text-2xl font-semibold mt-1 tabular-nums">{tile.value}</p>
          </div>
        ))}
      </div>

      {detail.connections.length > 0 && (
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-sm font-medium mb-3">{t("admin.colConnections")}</h2>
          <div className="flex flex-wrap gap-2">
            {detail.connections.map((conn) => (
              <span
                key={conn.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-hover text-sm"
              >
                <Link2 className="size-3.5 text-muted" />
                {conn.label}
                <span className="text-muted">· {conn.platform}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {detail.forms.length > 0 && (
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-sm font-medium mb-3">{t("admin.colForms")}</h2>
          <div className="flex flex-wrap gap-2">
            {detail.forms.map((form) => (
              <span
                key={form.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-hover text-sm"
              >
                <FileInput className="size-3.5 text-muted" />
                {form.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-surface overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Ism / Telefon</th>
              <th className="px-4 py-3 font-medium">Manba</th>
              <th className="px-4 py-3 font-medium">Holat</th>
              <th className="px-4 py-3 font-medium">{t("admin.colJoined")}</th>
            </tr>
          </thead>
          <tbody>
            {detail.leads.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  {t("admin.noLeadsYet")}
                </td>
              </tr>
            )}
            {detail.leads.map((lead) => (
              <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                <td className="px-4 py-3">
                  <div className="font-medium">{lead.name || lead.phone || lead.email || "—"}</div>
                  {lead.phone && <div className="text-xs text-muted">{lead.phone}</div>}
                </td>
                <td className="px-4 py-3 text-muted">{t(leadSourceKey(lead.source as LeadSource))}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[lead.status] ?? "bg-surface-hover text-muted"}`}>
                    {lead.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{formatDate(lead.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
