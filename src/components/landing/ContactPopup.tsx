"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { useT } from "@/i18n/client";
import { PAYMENT_TELEGRAM_USERNAME } from "@/lib/subscription";

const TELEGRAM_URL = `https://t.me/${PAYMENT_TELEGRAM_USERNAME}`;
const DELAY_MS = 8000;
// Shown once per browser tab session, so it does not come back on every page load.
const SEEN_KEY = "ls-contact-popup";

export function ContactPopup() {
  const { t } = useT();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // Storage blocked: still show it once for this page view.
    }
    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm animate-[popup-fade_0.25s_ease-out]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-popup-title"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-surface p-6 text-foreground shadow-2xl animate-[popup-in_0.3s_ease-out] sm:p-8"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("contactPopup.close")}
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-surface-hover text-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>

        <h2 id="contact-popup-title" className="pr-8 text-center text-xl font-bold leading-snug sm:text-2xl">
          👉 {t("contactPopup.title")}
        </h2>

        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex shrink-0 flex-col items-center gap-2"
          >
            <span className="text-xs text-muted">{t("contactPopup.scan")}</span>
            <span className="rounded-xl border border-border bg-white p-2 transition-transform group-hover:scale-[1.03]">
              <Image src="/telegram-qr.svg" alt="Telegram QR" width={156} height={156} unoptimized />
            </span>
          </a>

          <div className="flex flex-1 flex-col gap-4 text-center sm:text-left">
            <p className="text-sm leading-relaxed text-muted">{t("contactPopup.text")}</p>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2AABEE] px-5 py-3.5 font-semibold text-white transition-colors hover:bg-[#229ED9]"
            >
              <Send className="size-4" />
              {t("contactPopup.telegram")}
            </a>
            <p className="text-center text-xs text-muted">@{PAYMENT_TELEGRAM_USERNAME}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
