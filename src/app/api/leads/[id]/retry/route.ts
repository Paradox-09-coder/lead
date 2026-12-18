import { NextRequest, NextResponse } from "next/server";
import { localizedJson } from "@/i18n/api";
import { connectDB } from "@/lib/mongodb";
import { Lead } from "@/models/Lead";
import { getSessionUserId } from "@/lib/server-session";
import { requireServiceAccess } from "@/lib/service-access";
import { retryLead } from "@/lib/lead-delivery";
import { toErrorResponseBody } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) {
    return localizedJson({ message: "Avtorizatsiya talab qilinadi" }, { status: 401 });
  }
  const noAccess = await requireServiceAccess(userId);
  if (noAccess) return noAccess;

  try {
    await connectDB();
    const lead = await Lead.findOne({ _id: id, user: userId });
    if (!lead) {
      return localizedJson({ message: "Lid topilmadi" }, { status: 404 });
    }

    const updated = await retryLead(lead);
    if (updated.status === "failed") {
      return localizedJson({ message: updated.errorMessage ?? "Yuborilmadi" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (err) {
    const { message, status } = toErrorResponseBody(err);
    return localizedJson({ message }, { status });
  }
}
