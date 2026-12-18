// Subscription tariffs. Base price: $35 per 3 months; the yearly plan gets a
// 10% discount. Payment is arranged manually in Telegram, then an admin
// activates the chosen term from the "Mijozlar" page.
export const PAYMENT_TELEGRAM_USERNAME = "Jahongir_data365";
export const BASE_PRICE_3_MONTHS_USD = 35;
export const YEARLY_DISCOUNT_PERCENT = 10;

export const SUBSCRIPTION_MONTHS = [3, 6, 12] as const;
export type SubscriptionMonths = (typeof SUBSCRIPTION_MONTHS)[number];

export function isSubscriptionMonths(value: unknown): value is SubscriptionMonths {
  return SUBSCRIPTION_MONTHS.includes(value as SubscriptionMonths);
}

export function getSubscriptionPricing(months: SubscriptionMonths) {
  const perMonth = BASE_PRICE_3_MONTHS_USD / 3;
  const full = Math.round(perMonth * months * 100) / 100;
  const discountPercent = months === 12 ? YEARLY_DISCOUNT_PERCENT : 0;
  const total = Math.round(full * (1 - discountPercent / 100) * 100) / 100;
  return { months, full, total, discountPercent };
}

export function formatUsd(amount: number): string {
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

export function getTelegramPayUrl(text: string): string {
  return `https://t.me/${PAYMENT_TELEGRAM_USERNAME}?text=${encodeURIComponent(text)}`;
}

export function addMonths(from: Date, months: number): Date {
  const next = new Date(from);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function isSubscriptionActive(endsAt?: Date | null): boolean {
  return !!endsAt && new Date(endsAt).getTime() > Date.now();
}
