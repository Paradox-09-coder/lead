import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, CalendarDays, Receipt, Wallet } from "lucide-react";
import { isAdminSession } from "@/lib/server-session";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";
import { StatTile } from "@/components/dashboard/StatTile";
import { Avatar, Card, EmptyState, PageHeader } from "@/components/ui/glass";
import { formatUsd, isSubscriptionActive } from "@/lib/subscription";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { getT } from "@/i18n/server";

const MONTHS_SHOWN = 12;

// "2026-12" for the month a date falls in, Tashkent time.
function monthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: REPORT_TIMEZONE, year: "numeric", month: "2-digit" }).formatToParts(date);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

export default async function AdminPaymentsPage() {
  if (!(await isAdminSession())) redirect("/dashboard");

  const { t, locale } = await getT();
  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString(localeTag, { timeZone: REPORT_TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" });

  await connectDB();
  const [payments, activeSubs] = await Promise.all([
    Payment.find().sort({ createdAt: -1 }).lean(),
    User.countDocuments({ subscriptionEndsAt: { $gt: new Date() } }),
  ]);
  const users = await User.find({ _id: { $in: [...new Set(payments.map((p) => String(p.user)))] } })
    .select("fullName email subscriptionEndsAt")
    .lean();
  const userById = new Map(users.map((u) => [String(u._id), u]));

  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const thisMonthKey = monthKey(new Date());
  const thisMonth = payments.filter((p) => monthKey(p.createdAt) === thisMonthKey).reduce((sum, p) => sum + p.amount, 0);

  // Per client: total, count, last payment. Payments are newest first, so the first one seen is the last payment.
  const byClient = new Map<string, { id: string; total: number; count: number; last: Date }>();
  for (const p of payments) {
    const id = String(p.user);
    const row = byClient.get(id) ?? { id, total: 0, count: 0, last: p.createdAt };
    row.total += p.amount;
    row.count += 1;
    byClient.set(id, row);
  }
  const clients = [...byClient.values()].sort((a, b) => b.total - a.total);

  // Revenue for each of the last MONTHS_SHOWN months, oldest first.
  const monthTotals = new Map<string, number>();
  for (const p of payments) monthTotals.set(monthKey(p.createdAt), (monthTotals.get(monthKey(p.createdAt)) ?? 0) + p.amount);
  const now = new Date();
  const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS_SHOWN - 1 - i), 15));
    const key = monthKey(d);
    return {
      key,
      label: d.toLocaleDateString(localeTag, { month: "short", year: "2-digit", timeZone: REPORT_TIMEZONE }),
      amount: monthTotals.get(key) ?? 0,
    };
  });
  const maxMonth = Math.max(1, ...months.map((m) => m.amount));

  const clientName = (id: string) => userById.get(id)?.fullName ?? "—";

  return (
    <div className="space-y-5">
      <PageHeader title={t("admin.payTitle")} subtitle={t("admin.paySubtitle")} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile icon={Wallet} tile="green" label={t("admin.statRevenue")} value={formatUsd(total)} />
        <StatTile icon={CalendarDays} tile="blue" label={t("admin.statThisMonth")} value={formatUsd(thisMonth)} />
        <StatTile
          icon={Receipt}
          tile="purple"
          label={t("admin.statPayments")}
          value={String(payments.length)}
          trend={t("admin.statPaidClients", { count: clients.length })}
        />
        <StatTile icon={BadgeCheck} tile="teal" label={t("admin.statActiveSubs")} value={String(activeSubs)} />
      </div>

      {payments.length === 0 ? (
        <Card>
          <EmptyState icon={Receipt} title={t("admin.payTitle")} text={t("admin.noPayments")} />
        </Card>
      ) : (
        <>
          <Card title={t("admin.byMonth")} icon={CalendarDays} tile="blue">
            <div className="flex h-44 items-end gap-1.5 sm:gap-2.5">
              {months.map((m) => (
                <div key={m.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[0.6875rem] tabular-nums text-ink-2">{m.amount > 0 ? formatUsd(m.amount) : ""}</span>
                  <div
                    className="w-full max-w-10 rounded-t-md bg-accent"
                    style={{ height: `${(m.amount / maxMonth) * 100}%`, minHeight: m.amount > 0 ? 4 : 1, opacity: m.amount > 0 ? 1 : 0.25 }}
                  />
                  <span className="truncate text-[0.6875rem] text-ink-3">{m.label}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card title={t("admin.byClient")} icon={Wallet} tile="green" dense flush>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-ink-3">
                      <th className="px-4 py-2.5 font-medium">{t("admin.colClient")}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{t("admin.colPayCount")}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{t("admin.colTotalPaid")}</th>
                      <th className="px-4 py-2.5 font-medium">{t("admin.colLastPayment")}</th>
                      <th className="px-4 py-2.5 font-medium">{t("admin.colSubscription")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((c) => {
                      const user = userById.get(c.id);
                      const active = isSubscriptionActive(user?.subscriptionEndsAt);
                      return (
                        <tr key={c.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-2.5">
                            <Link href={`/dashboard/admin/${c.id}`} className="flex items-center gap-2 font-medium hover:text-primary">
                              <Avatar name={clientName(c.id)} size={28} />
                              <span className="min-w-0">
                                <span className="block truncate">{clientName(c.id)}</span>
                                <span className="block truncate text-xs font-normal text-ink-3">{user?.email}</span>
                              </span>
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{c.count}</td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatUsd(c.total)}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-ink-2">{formatDate(c.last)}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {active ? (
                              <span className="text-success">
                                {t("admin.subActive")} · {formatDate(user!.subscriptionEndsAt!)}
                              </span>
                            ) : (
                              <span className="text-ink-3">{t("admin.subExpired")}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title={t("admin.recent")} icon={Receipt} tile="purple" dense flush>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-ink-3">
                      <th className="px-4 py-2.5 font-medium">{t("admin.colDate")}</th>
                      <th className="px-4 py-2.5 font-medium">{t("admin.colClient")}</th>
                      <th className="px-4 py-2.5 font-medium">{t("admin.colTerm")}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{t("admin.colAmount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.slice(0, 30).map((p) => (
                      <tr key={String(p._id)} className="border-b border-border last:border-0">
                        <td className="px-4 py-2.5 whitespace-nowrap text-ink-2">{formatDate(p.createdAt)}</td>
                        <td className="px-4 py-2.5 truncate">{clientName(String(p.user))}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {t(`admin.months${p.months}`)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatUsd(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
