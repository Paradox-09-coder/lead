import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Payment } from "@/models/Payment";
import { getSessionUserId, isAdminSession } from "@/lib/server-session";
import { addMonths, isSubscriptionMonths, isSubscriptionActive } from "@/lib/subscription";
import { getSubscriptionPrices } from "@/lib/subscription-prices";

export const runtime = "nodejs";

// Admin-only: activate (or extend) a client's subscription for 3/6/12 months,
// or switch it off with { months: 0 }. If the current subscription is still
// running the new term is added after its end date.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
  }

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { months?: unknown } | null;
  const months = body?.months;

  await connectDB();
  const user = await User.findById(id);
  if (!user) {
    return NextResponse.json({ error: "Foydalanuvchi topilmadi" }, { status: 404 });
  }

  if (months === 0) {
    // Switching off ends the subscription now (not "never had one"), so CRM delivery stops and the client sees the
    // expired notice.
    user.subscriptionEndsAt = new Date();
    user.subscriptionMonths = undefined;
  } else if (isSubscriptionMonths(months)) {
    const start = isSubscriptionActive(user.subscriptionEndsAt) ? user.subscriptionEndsAt! : new Date();
    user.subscriptionEndsAt = addMonths(start, months);
    user.subscriptionMonths = months;
  } else {
    return NextResponse.json({ error: "Noto'g'ri muddat" }, { status: 400 });
  }

  await user.save();
  // Each activation is a payment taken in Telegram; record it at the tariff price for the "To'lovlar" analytics.
  if (isSubscriptionMonths(months)) {
    await Payment.create({
      user: user._id,
      months,
      amount: (await getSubscriptionPrices())[months],
      grantedBy: (await getSessionUserId()) ?? undefined,
    });
  }
  return NextResponse.json({ ok: true, subscriptionEndsAt: user.subscriptionEndsAt ?? null });
}
