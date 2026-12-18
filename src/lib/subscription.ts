// Subscription tariffs. Base price: $35 per month; the yearly plan gets a
// 10% discount. Payment is arranged manually in Telegram, then an admin
// activates the chosen term from the "Mijozlar" page.
export const PAYMENT_TELEGRAM_USERNAME = "Jahongir_data365";
export const PRICE_PER_MONTH_USD = 35;
export const YEARLY_DISCOUNT_PERCENT = 10;

// A warning shows in the dashboard this many days before the subscription ends.
export const EXPIRY_WARNING_DAYS = 7;

export const SUBSCRIPTION_MONTHS = [1, 3, 6, 12] as const;
export type SubscriptionMonths = (typeof SUBSCRIPTION_MONTHS)[number];

export function isSubscriptionMonths(value: unknown): value is SubscriptionMonths {
  return SUBSCRIPTION_MONTHS.includes(value as SubscriptionMonths);
}

export function getSubscriptionPricing(months: SubscriptionMonths) {
  const perMonth = PRICE_PER_MONTH_USD;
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

// Same day N months later; when that month is shorter (Jan 31 + 1 month) it is the last day of that month.
export function addMonths(from: Date, months: number): Date {
  const next = new Date(from);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return next;
}

export function isSubscriptionActive(endsAt?: Date | null): boolean {
  return !!endsAt && new Date(endsAt).getTime() > Date.now();
}

// A subscription was granted and its term has run out. Accounts that were never given one are not "expired".
export function isSubscriptionExpired(endsAt?: Date | null): boolean {
  return !!endsAt && !isSubscriptionActive(endsAt);
}

// Whole days left until the subscription ends (rounded up); null when none is running.
export function subscriptionDaysLeft(endsAt?: Date | null): number | null {
  if (!isSubscriptionActive(endsAt)) return null;
  return Math.ceil((new Date(endsAt!).getTime() - Date.now()) / 86_400_000);
}

// The services (connecting Facebook/CRM, integrations, forms, API, sending leads to the CRM) need a running
// subscription: accounts never given one and expired ones are both locked out. Admins are never blocked.
export function hasServiceAccess(user: { role?: string; subscriptionEndsAt?: Date | null }): boolean {
  return user.role === "admin" || isSubscriptionActive(user.subscriptionEndsAt);
}

export function canDeliverLeads(user: { role?: string; subscriptionEndsAt?: Date | null }): boolean {
  return hasServiceAccess(user);
}

// Dashboard pages a client without a subscription can still open; every other page shows "choose a plan".
export const OPEN_DASHBOARD_PATHS = ["/dashboard", "/dashboard/pricing", "/dashboard/settings"];
