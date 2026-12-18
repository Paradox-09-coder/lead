import { Check, Send } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { getSession } from "@/lib/server-session";
import { getT } from "@/i18n/server";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { SUBSCRIPTION_MONTHS, formatUsd, getTelegramPayUrl, isSubscriptionActive } from "@/lib/subscription";
import { getSubscriptionPrices, planDiscount } from "@/lib/subscription-prices";
import { PriceEditor } from "@/components/dashboard/PriceEditor";

export default async function PricingPage() {
  const { t, locale } = await getT();
  const localeTag = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";

  const session = await getSession();
  const isAdmin = session?.role === "admin";
  let endsAt: Date | null = null;
  let email = "";
  if (session?.userId && !isAdmin) {
    await connectDB();
    const user = await User.findById(session.userId).lean();
    endsAt = user?.subscriptionEndsAt ?? null;
    email = user?.email ?? "";
  }
  const active = isSubscriptionActive(endsAt);
  const prices = await getSubscriptionPrices();

  return (
    <div>
      <h1 className="text-2xl font-semibold">{t("subscription.title")}</h1>
      <p className="mt-1 text-sm text-muted">
        {isAdmin
          ? t("subscription.adminHint")
          : active
            ? t("subscription.activeUntil", {
                date: new Date(endsAt!).toLocaleDateString(localeTag, { timeZone: REPORT_TIMEZONE }),
              })
            : t("subscription.inactive")}
      </p>

      <div className="mt-6 grid sm:grid-cols-2 xl:grid-cols-4 gap-4 max-w-6xl">
        {SUBSCRIPTION_MONTHS.map((months) => {
          const price = planDiscount(prices, months);
          const popular = months === 12;
          const message = t("subscription.telegramMessage", {
            months,
            price: formatUsd(price.total),
            email,
          });
          return (
            <div
              key={months}
              className={`relative rounded-xl border p-5 flex flex-col ${
                popular ? "border-primary bg-primary/5" : "border-border bg-surface"
              }`}
            >
              {price.discountPercent > 0 && (
                <span className="absolute -top-3 right-4 rounded-full bg-primary text-white text-xs px-2.5 py-0.5">
                  −{price.discountPercent}%
                </span>
              )}
              <p className="font-semibold">{t(`subscription.plan${months}`)}</p>
              <p className="mt-2 text-3xl font-semibold">{formatUsd(price.total)}</p>
              {price.discountPercent > 0 && (
                <p className="text-sm text-muted line-through">{formatUsd(price.full)}</p>
              )}
              <p className="mt-1 text-xs text-muted">
                {t("subscription.perMonth", { price: formatUsd(Math.round((price.total / months) * 100) / 100) })}
              </p>

              <ul className="mt-4 mb-6 space-y-2 text-sm text-muted">
                {["feat1", "feat2", "feat3"].map((key) => (
                  <li key={key} className="flex items-start gap-2">
                    <Check className="size-4 text-success shrink-0 mt-0.5" />
                    {t(`subscription.${key}`)}
                  </li>
                ))}
              </ul>

              {!isAdmin && (
                <a
                  href={getTelegramPayUrl(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center justify-center gap-2 rounded-md bg-primary hover:bg-primary-hover text-white py-2.5 text-sm font-medium transition-colors"
                >
                  <Send className="size-4" />
                  {t("subscription.pay")}
                </a>
              )}
            </div>
          );
        })}
      </div>

      {isAdmin ? (
        <PriceEditor
          prices={prices}
          labels={{
            title: t("subscription.editTitle"),
            hint: t("subscription.editHint"),
            save: t("subscription.editSave"),
            saved: t("subscription.editSaved"),
            plans: Object.fromEntries(SUBSCRIPTION_MONTHS.map((m) => [m, t(`subscription.plan${m}`)])),
          }}
        />
      ) : (
        <p className="mt-4 text-xs text-muted">{t("subscription.note")}</p>
      )}
    </div>
  );
}
