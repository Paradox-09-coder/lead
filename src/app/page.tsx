import { connection } from "next/server";
import { Navbar } from "@/components/landing/Navbar";
import { LeadStory } from "@/components/landing/LeadStory";
import { LogoCarousel } from "@/components/landing/LogoCarousel";
import { ServicesGrid } from "@/components/landing/ServicesGrid";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";
import { ClientsSection } from "@/components/landing/ClientsSection";
import { ContactPopup } from "@/components/landing/ContactPopup";
import { SUBSCRIPTION_MONTHS } from "@/lib/subscription";
import { DEFAULT_SUBSCRIPTION_PRICES, getSubscriptionPrices, planDiscount } from "@/lib/subscription-prices";

export default async function Home() {
  // Rendered per request so a price the admin changes shows at once; the defaults stand in if the DB is unreachable.
  await connection();
  const prices = await getSubscriptionPrices().catch(() => DEFAULT_SUBSCRIPTION_PRICES);
  const plans = SUBSCRIPTION_MONTHS.map((months) => planDiscount(prices, months));

  return (
    <div className="flex-1 flex flex-col">
      <Navbar />
      <main className="flex-1">
        <LeadStory />
        <LogoCarousel />
        <ServicesGrid />
        <ClientsSection />
        <PricingSection plans={plans} />
      </main>
      <Footer />
      <ContactPopup />
    </div>
  );
}
