import Link from "next/link";
import { BadgeCheck, Calendar, CalendarDays, CalendarRange, ChartColumn, Gauge, Receipt, Wallet } from "lucide-react";
import { ChecklistCard } from "@/components/dashboard/ChecklistCard";
import { StatTile } from "@/components/dashboard/StatTile";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { Card, Meter, PageHeader, type TileColor } from "@/components/ui/glass";
import { LeadsTrendChart } from "@/components/charts/LeadsTrendChart";
import type { ActivityItem } from "@/lib/mock-data";
import { getT } from "@/i18n/server";
import { getSession } from "@/lib/server-session";
import { getPaymentTotals, type PaymentTotals } from "@/lib/payments";
import { formatUsd, isSubscriptionActive, subscriptionDaysLeft } from "@/lib/subscription";
import { getMonthlyLeadCount } from "@/lib/plans";
import { User } from "@/models/User";
import { getHomeStats, type HomeStats } from "@/lib/dashboard-stats";
import { leadSourceKey } from "@/lib/public-lead";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { connectDB } from "@/lib/mongodb";

const EMPTY_STATS: HomeStats = {
  today: { total: 0, delivered: 0 },
  week: { total: 0, delivered: 0 },
  month: { total: 0, delivered: 0 },
  recent: [],
  daily: [],
  hasAccountConnection: false,
  hasIntegration: false,
};

export default async function DashboardHomePage() {
  const { t, locale } = await getT();

  const session = await getSession();
  const userId = session?.userId ?? null;
  if (userId) await connectDB();
  const revenue: PaymentTotals | null = session?.role === "admin" ? await getPaymentTotals() : null;
  const [owner, monthlyLeads, stats] = userId
    ? await Promise.all([
        User.findById(userId).select("role subscriptionEndsAt subscriptionMonths").lean(),
        getMonthlyLeadCount(userId),
        getHomeStats(userId),
      ])
    : [null, 0, EMPTY_STATS];

  // Subscription card: the term given by an admin, how long is left, leads unlimited.
  const isAdmin = owner?.role === "admin";
  const subEndsAt = owner?.subscriptionEndsAt ?? null;
  const subActive = isSubscriptionActive(subEndsAt);
  const subDaysLeft = subscriptionDaysLeft(subEndsAt);
  const subMonths = owner?.subscriptionMonths ?? null;
  const subTermDays = subMonths ? subMonths * 30 : 30;
  const subLeftFraction = subActive && subDaysLeft !== null ? Math.min(1, subDaysLeft / subTermDays) : 0;

  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const formatTime = (date: Date) =>
    date.toLocaleString(localeTag, {
      timeZone: REPORT_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

  const periods: { icon: typeof Calendar; labelKey: string; stat: HomeStats["today"]; tile: TileColor }[] = [
    { icon: Calendar, labelKey: "dashboardHome.statToday", stat: stats.today, tile: "blue" },
    { icon: CalendarDays, labelKey: "dashboardHome.statWeek", stat: stats.week, tile: "teal" },
    { icon: CalendarRange, labelKey: "dashboardHome.statMonth", stat: stats.month, tile: "indigo" },
  ];

  const activity: ActivityItem[] = stats.recent.map((lead) => {
    const source = t(leadSourceKey(lead.source));
    return {
      id: lead.id,
      title: lead.name || lead.phone || t("leadTempo.unnamed"),
      subtitle: lead.formName ? `${source} · ${lead.formName}` : source,
      time: formatTime(lead.createdAt),
      status: lead.status,
      href: `/dashboard/lead-tempo/${lead.id}`,
    };
  });

  return (
    <div>
      <PageHeader title={t("dashboardHome.title")} subtitle={t("dashboardHome.subtitle")} />

      {revenue && (
        <Link href="/dashboard/admin/payments" className="stagger mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatTile icon={Wallet} tile="green" label={t("admin.statRevenue")} value={formatUsd(revenue.total)} />
          <StatTile icon={CalendarDays} tile="blue" label={t("admin.statThisMonth")} value={formatUsd(revenue.thisMonth)} />
          <StatTile
            icon={Receipt}
            tile="purple"
            label={t("admin.statPayments")}
            value={String(revenue.count)}
            trend={t("admin.statPaidClients", { count: revenue.paidClients })}
          />
          <StatTile icon={BadgeCheck} tile="teal" label={t("admin.statActiveSubs")} value={String(revenue.activeSubs)} />
        </Link>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ChecklistCard
            hasAccountConnection={stats.hasAccountConnection}
            hasIntegration={stats.hasIntegration}
          />

          <div className="stagger grid gap-3 sm:grid-cols-3 sm:gap-4">
            {periods.map(({ icon, labelKey, stat, tile }) => (
              <StatTile
                key={labelKey}
                tile={tile}
                icon={icon}
                label={t(labelKey)}
                value={stat.total.toLocaleString("en-US")}
                trend={t("dashboardHome.statDelivered", { count: stat.delivered.toLocaleString("en-US") })}
              />
            ))}
          </div>
        </div>

        <Card
          icon={Gauge}
          tile={subActive || isAdmin ? "green" : "orange"}
          title={
            isAdmin
              ? t("dashboardHome.subAdmin")
              : subActive && subMonths
                ? t(`subscription.plan${subMonths}`)
                : subEndsAt
                  ? t("dashboardHome.subExpired")
                  : t("dashboardHome.subNone")
          }
          subtitle={t("dashboardHome.planLabel")}
          className="self-start"
        >
          <p className="text-xs text-ink-3">
            {subActive
              ? t("dashboardHome.subActiveUntil", {
                  date: new Date(subEndsAt!).toLocaleDateString(localeTag, { timeZone: REPORT_TIMEZONE }),
                  days: subDaysLeft!,
                })
              : isAdmin
                ? "—"
                : t("dashboardHome.subOff")}
          </p>
          <Meter value={isAdmin ? 1 : subLeftFraction} className="mt-4" />
          <p className="num mt-2 text-xs text-ink-2">
            {t("dashboardHome.subLeadsUnlimited", { used: monthlyLeads.toLocaleString("en-US") })}
          </p>
          {!isAdmin && !subActive && (
            <Link href="/dashboard/pricing" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
              {t("subscription.renew")} →
            </Link>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <Card title={t("dashboardHome.trendTitle")} icon={ChartColumn} tile="blue">
          <LeadsTrendChart
            days={stats.daily}
            height={240}
            ariaLabel={t("dashboardHome.trendTitle")}
            labels={{
              delivered: t("reports.legendDelivered"),
              failed: t("reports.legendFailed"),
              waiting: t("reports.legendWaiting"),
              total: t("reports.colTotal"),
            }}
          />
        </Card>
      </div>

      <div className="mt-4">
        <ActivityFeed items={activity} />
      </div>
    </div>
  );
}
