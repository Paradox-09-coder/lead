import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";
import { REPORT_TIMEZONE } from "@/lib/reports";
import { addMonths, isSubscriptionMonths } from "@/lib/subscription";
import { getSubscriptionPrices } from "@/lib/subscription-prices";

// "2026-12" for the month a date falls in, Tashkent time.
export function paymentMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: REPORT_TIMEZONE, year: "numeric", month: "2-digit" }).formatToParts(date);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

// Subscriptions switched on before payments were recorded have no payment. Give each such client one payment for
// the term it was last given, at that tariff's price, dated when that term started. Clients who already have a
// payment are left alone, so this runs once per client.
export async function backfillMissingPayments(): Promise<void> {
  await connectDB();
  const paidUserIds = await Payment.distinct("user");
  const unpaid = await User.find({
    _id: { $nin: paidUserIds },
    subscriptionEndsAt: { $exists: true, $ne: null },
    subscriptionMonths: { $exists: true, $ne: null },
  })
    .select("subscriptionEndsAt subscriptionMonths")
    .lean();
  if (unpaid.length === 0) return;

  const prices = await getSubscriptionPrices();
  const docs = unpaid
    .filter((u) => isSubscriptionMonths(u.subscriptionMonths))
    .map((u) => {
      const months = u.subscriptionMonths as keyof typeof prices;
      const started = addMonths(new Date(u.subscriptionEndsAt!), -months);
      const createdAt = started.getTime() > Date.now() ? new Date() : started;
      return { user: u._id, months, amount: prices[months], createdAt, updatedAt: createdAt };
    });
  // Raw insert keeps the backdated createdAt (mongoose timestamps would set it to now).
  if (docs.length > 0) await Payment.collection.insertMany(docs);
}

export interface PaymentTotals {
  total: number;
  thisMonth: number;
  count: number;
  paidClients: number;
  activeSubs: number;
}

export async function getPaymentTotals(): Promise<PaymentTotals> {
  await backfillMissingPayments();
  const [payments, activeSubs] = await Promise.all([
    Payment.find().select("user amount createdAt").lean(),
    User.countDocuments({ subscriptionEndsAt: { $gt: new Date() } }),
  ]);
  const monthKey = paymentMonthKey(new Date());
  return {
    total: payments.reduce((sum, p) => sum + p.amount, 0),
    thisMonth: payments.filter((p) => paymentMonthKey(p.createdAt) === monthKey).reduce((sum, p) => sum + p.amount, 0),
    count: payments.length,
    paidClients: new Set(payments.map((p) => String(p.user))).size,
    activeSubs,
  };
}
