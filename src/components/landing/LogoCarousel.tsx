import { CAROUSEL_LOGOS } from "@/lib/mock-data";
import { getT } from "@/i18n/server";
import { BrandLogo } from "@/components/landing/BrandLogo";

export async function LogoCarousel() {
  const { t } = await getT();
  // Four copies: the list is short, and the marquee shifts by half its width.
  const track = [...CAROUSEL_LOGOS, ...CAROUSEL_LOGOS, ...CAROUSEL_LOGOS, ...CAROUSEL_LOGOS];

  return (
    <section className="border-y border-border bg-surface/50 py-10 overflow-hidden">
      <p className="text-center text-xs tracking-widest text-muted uppercase mb-6">
        {t("logoCarousel.title")}
      </p>
      <div className="flex w-max animate-marquee">
        {track.map((logo, index) => (
          <div key={`${logo.name}-${index}`} className="flex items-center gap-2 px-8 shrink-0">
            <BrandLogo brand={logo.brand} />
            <span className="text-sm text-muted whitespace-nowrap">{logo.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
