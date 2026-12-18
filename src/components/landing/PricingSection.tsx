"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Reveal } from "@/components/landing/Reveal";
import { useT } from "@/i18n/client";

// One subscription term as shown on the landing page. Prices come from the server (the ones the admin set on the
// "Tariflar" page), so this list matches what clients see in their dashboard.
export interface LandingPlan {
  months: number;
  total: number;
  full: number;
  discountPercent: number;
}

const FEATURE_KEYS = ["pricing.feature.leadsUnlimited", "subscription.feat1", "subscription.feat2", "subscription.feat3"];

function formatUsd(amount: number): string {
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

export function PricingSection({ plans }: { plans: LandingPlan[] }) {
  const { t } = useT();

  return (
    <section id="narxlar" className="mx-auto max-w-6xl px-6 py-20">
      <Reveal className="text-center">
        <h2 className="text-3xl font-bold tracking-tight">{t("pricing.title")}</h2>
        <p className="mt-3 text-muted">{t("pricing.subtitle")}</p>
      </Reveal>

      <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {plans.map((plan, index) => {
          const highlighted = plan.months === 12;
          return (
            <Reveal key={plan.months} delayMs={index * 80}>
              <div
                className={`h-full flex flex-col rounded-xl border p-6 relative ${
                  highlighted ? "border-primary bg-primary/5" : "border-border bg-surface"
                }`}
              >
                {plan.discountPercent > 0 && (
                  <span className="absolute -top-3 right-4 rounded-full bg-primary text-white text-xs px-2.5 py-0.5">
                    −{plan.discountPercent}%
                  </span>
                )}
                <h3 className="font-semibold">{t(`subscription.plan${plan.months}`)}</h3>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{formatUsd(plan.total)}</span>
                  {plan.discountPercent > 0 && (
                    <span className="text-sm text-muted line-through">{formatUsd(plan.full)}</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {t("subscription.perMonth", {
                    price: formatUsd(Math.round((plan.total / plan.months) * 100) / 100),
                  })}
                </p>

                <ul className="mt-5 mb-6 space-y-2.5">
                  {FEATURE_KEYS.map((key) => (
                    <li key={key} className="flex items-start gap-2 text-sm">
                      <Check className="size-4 text-success shrink-0 mt-0.5" />
                      <span className="text-muted">{t(key)}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/register"
                  className={`mt-auto block text-center rounded-md py-2.5 text-sm font-medium transition-colors ${
                    highlighted
                      ? "bg-primary hover:bg-primary-hover text-white"
                      : "border border-border hover:bg-surface-hover"
                  }`}
                >
                  {t("pricing.select")}
                </Link>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
