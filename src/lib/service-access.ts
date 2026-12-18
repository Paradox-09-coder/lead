import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { hasServiceAccess } from "@/lib/subscription";
import { localizedJson } from "@/i18n/api";

export const NO_SUBSCRIPTION_MESSAGE = "Bu xizmat uchun faol obuna kerak. Tarifni tanlang";

// True when this account may use the services: an admin, or a client whose subscription is running.
export async function userHasServiceAccess(userId: string): Promise<boolean> {
  await connectDB();
  const user = await User.findById(userId).select("role subscriptionEndsAt").lean();
  return !!user && hasServiceAccess(user);
}

// For API routes that connect or run a service: a 402 response when the account has no running subscription,
// or null when the request may go on.
export async function requireServiceAccess(userId: string) {
  if (await userHasServiceAccess(userId)) return null;
  return localizedJson({ message: NO_SUBSCRIPTION_MESSAGE }, { status: 402 });
}
