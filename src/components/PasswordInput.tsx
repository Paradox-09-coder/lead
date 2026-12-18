"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/i18n/client";

// A password field with an eye button that shows or hides what was typed.
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { t } = useT();
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input {...props} type={visible ? "text" : "password"} className={`${className} pe-10`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("auth.hidePassword") : t("auth.showPassword")}
        aria-pressed={visible}
        className="absolute inset-y-0 end-0 grid w-10 place-items-center text-muted hover:text-primary"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
