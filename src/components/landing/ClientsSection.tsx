"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";

// Same "Mijozlarimiz" block as on data365.uz: logos by industry, 12 shown, the rest behind "show more".

/* Very wide logos are width-capped by .clients-logo-img and look tiny — scale them up a bit */
const LOGO_SCALE: Record<string, number> = {
  'Contact marketing': 1.4, 'Abdukarim Mirzayev': 1.4, 'Logistar Academy': 1.4,
  'Jahon School': 1.4, 'Basyra': 1.4, 'Aman Residence': 1.4, 'Bestune': 1.4,
  'MacBro': 1.35, 'Mus.png': 1.35, 'Ethno Logistics': 1.35, 'Meraki': 1.35,
  'Isystem': 1.3, 'Space Academy': 1.3, 'Aist': 1.25,
}

function getLogoScale(src: string): string | undefined {
  if (src.includes('wyndham')) return 'scale(1.5)'
  if (src.includes('Windward')) return 'scale(1.3)'
  for (const [key, s] of Object.entries(LOGO_SCALE)) {
    if (src.includes(key)) return `scale(${s})`
  }
  return undefined
}

/* Ta'lim category logos — famous logos first, then rest */
const TALIM_LOGOS: string[] = [
  "/mijozlar-logo/Ta'lim/Najot_Talim.svg",
  "/mijozlar-logo/Ta'lim/mohirdev.svg",
  "/mijozlar-logo/Ta'lim/Shayx Muhammad Sodiq Akademiyasi.svg",
  "/mijozlar-logo/Ta'lim/My Life Planner.svg",
  "/mijozlar-logo/Ta'lim/Mfaktor Biznes Maktabi.svg",
  "/mijozlar-logo/Ta'lim/Singapore International School.svg",
  "/mijozlar-logo/Ta'lim/Japan Digital University.svg",
  "/mijozlar-logo/Ta'lim/Cambridge International College.svg",
  "/mijozlar-logo/Ta'lim/Cambridge International University.svg",
  "/mijozlar-logo/Ta'lim/Kalima Til Programmasi.svg",
  "/mijozlar-logo/Ta'lim/edulink.uz.svg",
  "/mijozlar-logo/Ta'lim/edulinkone.svg",
  "/mijozlar-logo/Ta'lim/Harrison land.svg",
  "/mijozlar-logo/Ta'lim/Thompson Land.svg",
  "/mijozlar-logo/Ta'lim/Colba.svg",
  "/mijozlar-logo/Ta'lim/Dental Academy.svg",
  "/mijozlar-logo/Ta'lim/Edu-Action.svg",
  "/mijozlar-logo/Ta'lim/Robbit.svg",
  "/mijozlar-logo/Ta'lim/Ash-SHOSHIY ACADEMY.svg",
  "/mijozlar-logo/Ta'lim/DARGAH.svg",
  "/mijozlar-logo/Ta'lim/Grant Plus Education.svg",
  "/mijozlar-logo/Ta'lim/Inbrain.svg",
  "/mijozlar-logo/Ta'lim/Katta Tanaffus.svg",
  "/mijozlar-logo/Ta'lim/Kompass.svg",
  "/mijozlar-logo/Ta'lim/Muallim O'quv Markazi.svg",
  "/mijozlar-logo/Ta'lim/Muhandis.uz.svg",
  "/mijozlar-logo/Ta'lim/Siddiqalar.svg",
  "/mijozlar-logo/Ta'lim/Speedo.svg",
  "/mijozlar-logo/Ta'lim/Top Brains.svg",
  "/mijozlar-logo/Ta'lim/Sales doctor.svg",
  "/mijozlar-logo/Ta'lim/DENGIZ CONSULTING.svg",
  "/mijozlar-logo/Ta'lim/ASSODIQ.svg",
  "/mijozlar-logo/Ta'lim/Isystem.png",
  "/mijozlar-logo/Ta'lim/Mfaktor.png",
  "/mijozlar-logo/Ta'lim/Space Academy.png",
  "/mijozlar-logo/Ta'lim/Basyra.png",
  "/mijozlar-logo/Ta'lim/Thompson.png",
  "/mijozlar-logo/Ta'lim/Zamaxshariy.png",
  "/mijozlar-logo/Ta'lim/Jahon School.png",
  "/mijozlar-logo/Ta'lim/Aist.png",
  "/mijozlar-logo/Ta'lim/Yuksalish Maktabi.png",
  "/mijozlar-logo/Ta'lim/Reiwa.png",
  "/mijozlar-logo/Ta'lim/Al-Fajr Academy.png",
]

/* Savdo category logos */
const SAVDO_LOGOS: string[] = [
  "/mijozlar-logo/Savdo/King Motors.svg",
  "/mijozlar-logo/Savdo/Nefis.svg",
  "/mijozlar-logo/Savdo/ACHAM.svg",
  "/mijozlar-logo/Savdo/Hongqi.svg",
  "/mijozlar-logo/Savdo/Ted House.svg",
  "/mijozlar-logo/Savdo/Nama.svg",
  "/mijozlar-logo/Savdo/GRAND FITNESS.svg",
  "/mijozlar-logo/Savdo/POWERGYM.svg",
  "/mijozlar-logo/Savdo/ilevel.svg",
  "/mijozlar-logo/Savdo/Master Matras.svg",
  "/mijozlar-logo/Savdo/Emerich.svg",
  "/mijozlar-logo/Savdo/UZBEKSTONE.svg",
  "/mijozlar-logo/Savdo/Roma Wood.svg",
  "/mijozlar-logo/Savdo/Tashkent Metal.svg",
  "/mijozlar-logo/Savdo/DON XOLM.svg",
  "/mijozlar-logo/Savdo/PREMIUM BELT TECH.svg",
  "/mijozlar-logo/Savdo/Hamkor Qurilish.svg",
  "/mijozlar-logo/Savdo/mondo ice cream.svg",
  "/mijozlar-logo/Savdo/Home Life Climate.svg",
  "/mijozlar-logo/Savdo/FLAKON.UZ.svg",
  "/mijozlar-logo/Savdo/imulife.svg",
  "/mijozlar-logo/Savdo/MBG HOUSE.svg",
  "/mijozlar-logo/Savdo/LOVULAR.svg",
  "/mijozlar-logo/Savdo/Sapphire Terrace.svg",
  "/mijozlar-logo/Savdo/Dafex Motors.svg",
  "/mijozlar-logo/Savdo/Zahratun.svg",
  "/mijozlar-logo/Savdo/Zohirshoh mebel.svg",
  "/mijozlar-logo/Savdo/Qalbinur Mebel.svg",
  "/mijozlar-logo/Savdo/MIX INFO furniture.svg",
  "/mijozlar-logo/Savdo/Kushon Building.svg",
  "/mijozlar-logo/Savdo/Imperial Design Company.svg",
  "/mijozlar-logo/Savdo/SHABNAM ELEGANT.svg",
  "/mijozlar-logo/Savdo/ISSO.svg",
  "/mijozlar-logo/Savdo/Ortechno.svg",
  "/mijozlar-logo/Savdo/applekor.svg",
  "/mijozlar-logo/Savdo/VITOUR.svg",
  "/mijozlar-logo/Moliya/UZMETER.svg",
  "/mijozlar-logo/Logistika/Vitana.svg",
  "/mijozlar-logo/Savdo/Hilol Nashr.png",
  "/mijozlar-logo/Savdo/Aman Residence.png",
  "/mijozlar-logo/Savdo/Golden Lake.png",
  "/mijozlar-logo/Savdo/Bestune.png",
  "/mijozlar-logo/Savdo/Turbo Motor.png",
  "/mijozlar-logo/Savdo/O24.png",
  "/mijozlar-logo/Savdo/MacBro.png",
  "/mijozlar-logo/Savdo/Hasana.png",
  "/mijozlar-logo/Savdo/Mus.png",
  "/mijozlar-logo/Savdo/Probox.png",
]

/* Logistika category logos */
const LOGISTIKA_LOGOS: string[] = [
  "/mijozlar-logo/Logistika/HSL.svg",
  "/mijozlar-logo/Logistika/Lucid Logistics Academy.svg",
  "/mijozlar-logo/Logistika/Ethno Logistics.png",
  "/mijozlar-logo/Logistika/Logistar Academy.png",
]

/* Xizmat category logos */
const XIZMAT_LOGOS: string[] = [
  "/mijozlar-logo/Moliya/UTAX.svg",
  "/mijozlar-logo/Moliya/EBAHOLASH.svg",
  "/mijozlar-logo/Boshqalar/BIS.svg",
  "/mijozlar-logo/Boshqalar/DENGIZ CONSULTING GROUP.svg",
  "/mijozlar-logo/Boshqalar/EduMaster.svg",
  "/mijozlar-logo/Boshqalar/Madad cleaning.svg",
  "/logos/wyndham.svg",
  "/mijozlar-logo/Boshqalar/Tanzif.svg",
  "/mijozlar-logo/Boshqalar/Windward Mayreau.svg",
  "/mijozlar-logo/Xizmat/Smart Oila.png",
  "/mijozlar-logo/Xizmat/Adworld.png",
  "/mijozlar-logo/Xizmat/All Translation Services.png",
  "/mijozlar-logo/Xizmat/B2B Visa.png",
]

/* Tur firma category logos */
const TUR_FIRMA_LOGOS: string[] = [
  "/mijozlar-logo/Tur firma/Turissimo.svg",
  "/mijozlar-logo/Tur firma/TOUREAST.svg",
  "/mijozlar-logo/Tur firma/olcha sayohat.svg",
  "/mijozlar-logo/Tur firma/DIMAX TOUR.svg",
  "/mijozlar-logo/Tur firma/REAL DREAMS.svg",
  "/mijozlar-logo/Tur firma/Crystal Resort.png",
  "/mijozlar-logo/Tur firma/Makan United.png",
]

/* Boshqalar category logos */
const BOSHQALAR_LOGOS: string[] = [
  "/mijozlar-logo/IT & Tech/IMAN.svg",
  "/mijozlar-logo/IT & Tech/LOLA Animation.svg",
  "/mijozlar-logo/Boshqalar/ZONE.svg",
  "/mijozlar-logo/Boshqalar/OSTEOPATSIYA UZ.svg",
  "/mijozlar-logo/Boshqalar/TEZ DORI.svg",
  "/mijozlar-logo/Boshqalar/PLUS TAXI.svg",
  "/mijozlar-logo/Boshqalar/TAXI N1.svg",
  "/mijozlar-logo/Boshqalar/Abdukarim Mirzayev.png",
  "/mijozlar-logo/Boshqalar/Meraki.png",
  "/mijozlar-logo/Boshqalar/Contact marketing.png",
]

const FILTER = "brightness(0) invert(0.92) sepia(0.05) hue-rotate(10deg)";

function keepsColour(src: string) {
  return src.includes("wyndham") || src.includes("Windward");
}

export function ClientsSection() {
  const { t } = useT();
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const categories = [
    { label: t("clients.catEducation"), logos: TALIM_LOGOS },
    { label: t("clients.catSales"), logos: SAVDO_LOGOS },
    { label: t("clients.catLogistics"), logos: LOGISTIKA_LOGOS },
    { label: t("clients.catService"), logos: XIZMAT_LOGOS },
    { label: t("clients.catTour"), logos: TUR_FIRMA_LOGOS },
    { label: t("clients.catOther"), logos: BOSHQALAR_LOGOS },
  ];
  const logos = categories[active].logos;

  return (
    <section
      id="mijozlar"
      style={{
        paddingLeft: "clamp(20px, 5vw, 80px)",
        paddingRight: "clamp(20px, 5vw, 80px)",
        paddingTop: 80,
        paddingBottom: 80,
        background: "#000000",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        .clients-logo-img { max-width: 65%; max-height: 55%; }
        @media (max-width: 767px) {
          .clients-tabs { flex-wrap: nowrap !important; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px; }
          .clients-tabs::-webkit-scrollbar { display: none; }
          .clients-tabs button { padding-top: 5px !important; padding-bottom: 5px !important; }
        }
      `}</style>

      <div style={{ position: "relative", zIndex: 1, maxWidth: 900, marginLeft: "auto", marginRight: "auto", width: "100%" }}>
        <div style={{ marginBottom: 40 }}>
          <h2 className="text-3xl font-bold leading-tight md:text-4xl" style={{ color: "rgba(255,255,255,0.95)" }}>
            {t("clients.title")}
          </h2>
          <p style={{ marginTop: 8, fontSize: 14, color: "rgba(255,255,255,0.45)", maxWidth: 480 }}>{t("clients.subtitle")}</p>
        </div>

        <div className="clients-tabs" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 32 }}>
          {categories.map((cat, i) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => {
                setActive(i);
                setShowAll(false);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "9px 18px",
                borderRadius: 999,
                border: active === i ? "1px solid rgba(255,255,255,0.5)" : "1px solid rgba(255,255,255,0.20)",
                background: active === i ? "#ffffff" : "rgba(255,255,255,0.10)",
                color: active === i ? "#111111" : "rgba(255,255,255,0.85)",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 180ms ease",
                whiteSpace: "nowrap",
              }}
            >
              {cat.label}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 20,
                  height: 18,
                  padding: "0 5px",
                  borderRadius: 999,
                  background: active === i ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.14)",
                  color: active === i ? "#111" : "rgba(255,255,255,0.85)",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {cat.logos.length}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" style={{ width: "100%" }}>
          {logos.map((src, i) => (
            <div
              key={src}
              className={!showAll && i >= 12 ? "hidden" : "flex"}
              style={{
                background: "rgba(255,255,255,0.06)",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.10)",
                aspectRatio: "1 / 1",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 16px",
                overflow: "visible",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={encodeURI(src)}
                alt=""
                loading="lazy"
                className="clients-logo-img"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  display: "block",
                  filter: keepsColour(src) ? "none" : FILTER,
                  transform: getLogoScale(src),
                }}
              />
            </div>
          ))}
        </div>

        {logos.length > 12 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="flex"
            style={{
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              width: "100%",
              marginTop: 12,
              padding: "10px 0",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.15)",
              background: "rgba(255,255,255,0.06)",
              color: "rgba(255,255,255,0.7)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {showAll ? t("clients.showLess") : t("clients.showMore")}
            <span style={{ fontSize: 10, transform: showAll ? "rotate(180deg)" : "none", transition: "transform 200ms" }}>▼</span>
          </button>
        )}
      </div>
    </section>
  );
}
