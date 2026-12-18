import { connectDB } from "@/lib/mongodb";
import { Setting } from "@/models/Setting";
import { SUBSCRIPTION_MONTHS, getSubscriptionPricing, type SubscriptionMonths } from "@/lib/subscription";

// Tariff prices in USD, by term. Admins edit them on the "Tariflar" page; until then the defaults
// from lib/subscription ($35 a month, 10% off the year) apply.
export type SubscriptionPrices = Record<SubscriptionMonths, number>;

const SETTING_KEY = "subscriptionPrices";

export const DEFAULT_SUBSCRIPTION_PRICES = Object.fromEntries(
  SUBSCRIPTION_MONTHS.map((months) => [months, getSubscriptionPricing(months).total]),
) as SubscriptionPrices;

export function isValidPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 1_000_000;
}

export async function getSubscriptionPrices(): Promise<SubscriptionPrices> {
  await connectDB();
  const doc = await Setting.findOne({ key: SETTING_KEY }).lean();
  const stored = (doc?.value ?? {}) as Partial<Record<string, unknown>>;
  const prices = { ...DEFAULT_SUBSCRIPTION_PRICES };
  for (const months of SUBSCRIPTION_MONTHS) {
    const value = stored[String(months)];
    if (isValidPrice(value)) prices[months] = value;
  }
  return prices;
}

export async function saveSubscriptionPrices(prices: SubscriptionPrices): Promise<void> {
  await connectDB();
  const value = Object.fromEntries(SUBSCRIPTION_MONTHS.map((months) => [String(months), prices[months]]));
  await Setting.updateOne({ key: SETTING_KEY }, { $set: { value } }, { upsert: true });
}

// A plan's price compared with paying the 1-month price every month: the saving shown on the card.
export function planDiscount(prices: SubscriptionPrices, months: SubscriptionMonths) {
  const full = Math.round(prices[1] * months * 100) / 100;
  const total = prices[months];
  const discountPercent = months === 1 || total >= full ? 0 : Math.round((1 - total / full) * 100);
  return { months, full, total, discountPercent };
}
