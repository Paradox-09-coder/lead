import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { getT } from "@/i18n/server";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { EXPIRY_WARNING_DAYS, isSubscriptionExpired, subscriptionDaysLeft } from "@/lib/subscription";

// Warns a client whose subscription ends within EXPIRY_WARNING_DAYS, or has already ended (leads then stop going to
// the CRM). Renders nothing for admins, for accounts never given a subscription, and when the term is far off.
export async function SubscriptionBanner({ userId }: { userId: string }) {
  await connectDB();
  const user = await User.findById(userId).select("role subscriptionEndsAt").lean();
  if (!user || user.role === "admin" || !user.subscriptionEndsAt) return null;

  const expired = isSubscriptionExpired(user.subscriptionEndsAt);
  const daysLeft = subscriptionDaysLeft(user.subscriptionEndsAt);
  if (!expired && (daysLeft === null || daysLeft > EXPIRY_WARNING_DAYS)) return null;

  const { t, locale } = await getT();
  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const date = new Date(user.subscriptionEndsAt).toLocaleDateString(localeTag, { timeZone: REPORT_TIMEZONE });

  return (
    <div
      role="alert"
      className={`mb-5 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
        expired ? "border-red-500/40 bg-red-500/10" : "border-amber-500/40 bg-amber-500/10"
      }`}
    >
      <AlertTriangle className={`size-4 shrink-0 ${expired ? "text-red-500" : "text-amber-500"}`} />
      <p className="flex-1 min-w-0">
        {expired ? t("subscription.expired") : t("subscription.expiresSoon", { date, days: daysLeft! })}
      </p>
      <Link
        href="/dashboard/pricing"
        className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-primary-hover"
      >
        {t("subscription.renew")}
      </Link>
    </div>
  );
}
