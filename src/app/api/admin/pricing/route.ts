import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/server-session";
import { SUBSCRIPTION_MONTHS } from "@/lib/subscription";
import { isValidPrice, saveSubscriptionPrices, type SubscriptionPrices } from "@/lib/subscription-prices";

export const runtime = "nodejs";

// Admin-only: set the tariff prices. Body: { prices: { "1": 35, "3": 105, "6": 210, "12": 378 } }.
export async function POST(request: NextRequest) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { prices?: Record<string, unknown> } | null;
  const prices = {} as SubscriptionPrices;
  for (const months of SUBSCRIPTION_MONTHS) {
    const value = Number(body?.prices?.[String(months)]);
    if (!isValidPrice(value)) {
      return NextResponse.json({ error: "Narx noto'g'ri: musbat son kiriting" }, { status: 400 });
    }
    prices[months] = Math.round(value * 100) / 100;
  }

  await saveSubscriptionPrices(prices);
  return NextResponse.json({ ok: true, prices });
}
