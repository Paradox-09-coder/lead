import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, EmptyState } from "@/components/ui/glass";
import { getT } from "@/i18n/server";

// Shown in place of a service page to a client without a running subscription.
export async function ServiceLocked() {
  const { t } = await getT();
  return (
    <Card>
      <EmptyState
        icon={Lock}
        title={t("subscription.lockedTitle")}
        text={t("subscription.lockedText")}
        action={
          <Link
            href="/dashboard/pricing"
            className="inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            {t("subscription.choosePlan")}
          </Link>
        }
      />
    </Card>
  );
}
