"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Database,
  Megaphone,
  PhoneCall,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { BrandLogo } from "@/components/landing/BrandLogo";
import { Reveal } from "@/components/landing/Reveal";
import { useT } from "@/i18n/client";
import styles from "./LeadStory.module.css";

type Translate = (key: string) => string;

interface DemoRow {
  label: string;
  value: string;
  tone?: "good" | "accent";
}

interface StoryStep {
  icon: LucideIcon | "logo";
  key: string;
  color: string;
  rows: (t: Translate) => DemoRow[];
}

const LEAD_NAME = "Aziz Karimov";
const LEAD_PHONE = "+998 90 123 45 67";

const STEPS: StoryStep[] = [
  {
    icon: Megaphone,
    key: "s1",
    color: "#3b82f6",
    rows: (t) => [
      { label: t("leadStory.rowAd"), value: t("leadStory.rowAdValue") },
      { label: t("leadStory.rowPlace"), value: "Facebook · Instagram" },
    ],
  },
  {
    icon: ClipboardList,
    key: "s2",
    color: "#6366f1",
    rows: (t) => [
      { label: t("leadStory.rowName"), value: LEAD_NAME },
      { label: t("leadStory.rowPhone"), value: LEAD_PHONE },
      { label: t("leadStory.rowQuestion"), value: t("leadStory.rowQuestionValue") },
    ],
  },
  {
    icon: "logo",
    key: "s3",
    color: "#8b5cf6",
    rows: (t) => [
      { label: t("leadStory.rowName"), value: `→ ${t("leadStory.rowName")}`, tone: "accent" },
      { label: t("leadStory.rowPhone"), value: `→ ${t("leadStory.rowPhone")}`, tone: "accent" },
      { label: t("leadStory.rowQuestion"), value: `→ ${t("leadStory.rowNewField")}`, tone: "accent" },
    ],
  },
  {
    icon: Database,
    key: "s4",
    color: "#10b981",
    rows: (t) => [
      { label: "CRM", value: "Bitrix24 · amoCRM" },
      { label: t("leadStory.rowStage"), value: t("leadStory.rowStageValue") },
      { label: t("leadStory.rowStatus"), value: t("leadStory.rowDelivered"), tone: "good" },
    ],
  },
  {
    icon: PhoneCall,
    key: "s5",
    color: "#14b8a6",
    rows: (t) => [
      { label: t("leadStory.rowNewLead"), value: LEAD_NAME },
      { label: t("leadStory.rowPhone"), value: LEAD_PHONE, tone: "good" },
    ],
  },
  {
    icon: BarChart3,
    key: "s6",
    color: "#0ea5e9",
    rows: (t) => [
      { label: t("leadStory.rowToday"), value: t("leadStory.rowTodayValue") },
      { label: t("leadStory.rowForm"), value: t("leadStory.rowAdValue") },
      { label: t("leadStory.rowDelivered"), value: "100%", tone: "good" },
    ],
  },
];

function StepIcon({ step }: { step: StoryStep }) {
  if (step.icon === "logo") return <Logo size={22} />;
  const Icon = step.icon;
  return <Icon className="size-5" style={{ color: step.color }} strokeWidth={2} />;
}

function PrimaryCta({ children }: { children: ReactNode }) {
  return (
    <Link
      href="/register"
      className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-medium text-white shadow-[0_8px_28px_rgba(99,102,241,0.35)] transition-colors hover:bg-primary-hover"
    >
      <Rocket className="size-4" />
      {children}
    </Link>
  );
}

function DemoCard({ rows }: { rows: DemoRow[] }) {
  return (
    <dl className="mt-5 divide-y divide-border rounded-lg border border-border bg-background/60 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-4 px-3.5 py-2">
          <dt className="min-w-0 text-muted">{row.label}</dt>
          <dd
            className={`text-right font-medium ${
              row.tone === "good" ? "text-success" : row.tone === "accent" ? "text-primary-strong" : ""
            }`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Facebook → LeadSync → CRM, with dots running along the joins (CSS only, no scroll work).
function FlowStrip() {
  const node = "grid place-items-center rounded-2xl border border-border bg-surface shadow-sm";
  return (
    <div aria-hidden className="mt-12 flex items-center justify-center gap-2 sm:gap-4">
      <div className={`${node} size-14 sm:size-16`}>
        <BrandLogo brand="facebook" className="size-8" />
      </div>
      <span className={styles.wire} />
      <div className={`${node} size-14 ring-4 ring-primary/15 sm:size-16`}>
        <Logo size={32} />
      </div>
      <span className={styles.wire} />
      <div className="flex flex-col gap-2">
        <div className={`${node} size-12`}>
          <BrandLogo brand="bitrix24" className="size-7" />
        </div>
        <div className={`${node} size-12`}>
          <BrandLogo brand="amocrm" className="size-7" />
        </div>
      </div>
    </div>
  );
}

// The landing page's opening: a plain hero, then the lead's route as six readable cards.
export function LeadStory() {
  const { t } = useT();

  return (
    <>
      <section className={`${styles.hero} relative overflow-hidden px-6 pb-20 pt-36 text-center sm:pt-44`}>
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-1.5 text-xs text-muted">
          <span className="size-1.5 rounded-full bg-success" />
          {t("leadStory.badge")}
        </p>
        <h1 className="mx-auto max-w-4xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
          {t("leadStory.titlePart1")}{" "}
          <span className="bg-gradient-to-r from-[#3b82f6] via-[#8b5cf6] to-[#10b981] bg-clip-text text-transparent">
            {t("leadStory.titleAccent")}
          </span>{" "}
          {t("leadStory.titlePart2")}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">{t("leadStory.subtitle")}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <PrimaryCta>{t("leadStory.cta")}</PrimaryCta>
          <a
            href="#qanday-ishlaydi"
            className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-3 font-medium text-foreground transition-colors hover:bg-surface-hover"
          >
            {t("nav.howItWorks")}
            <ArrowRight className="size-4" />
          </a>
        </div>
        <FlowStrip />
      </section>

      <section id="qanday-ishlaydi" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("nav.howItWorks")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">{t("leadStory.howSubtitle")}</p>
        </Reveal>

        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.key}>
              <Reveal delayMs={(i % 3) * 90} className="h-full">
                <div className="flex h-full flex-col rounded-xl border border-border bg-surface p-6 transition-colors hover:border-primary/40">
                  <div className="flex items-center justify-between">
                    <span
                      className="grid size-10 place-items-center rounded-lg"
                      style={{ background: `color-mix(in srgb, ${step.color} 14%, transparent)` }}
                    >
                      <StepIcon step={step} />
                    </span>
                    <span className="text-sm font-semibold tabular-nums" style={{ color: step.color }}>
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug">{t(`leadStory.${step.key}Title`)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{t(`leadStory.${step.key}Body`)}</p>
                  <div className="mt-auto">
                    <DemoCard rows={step.rows(t)} />
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal className="mt-20 text-center">
          <h2 className="mx-auto max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            {t("leadStory.finalTitle")}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">{t("leadStory.finalBody")}</p>
          <div className="mx-auto mt-8 grid w-full max-w-3xl grid-cols-3 gap-2 sm:gap-4">
            {["stat1", "stat2", "stat3"].map((key) => (
              <div key={key} className="rounded-xl border border-border bg-surface p-3 text-left sm:p-5">
                <p className="text-xl font-bold sm:text-3xl">{t(`leadStory.${key}Value`)}</p>
                <p className="mt-1 text-xs text-muted sm:text-sm">{t(`leadStory.${key}Label`)}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <PrimaryCta>{t("leadStory.cta")}</PrimaryCta>
          </div>
        </Reveal>
      </section>
    </>
  );
}
