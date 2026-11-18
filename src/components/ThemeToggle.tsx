"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ theme }: { theme: "dark" | "light" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    const next = theme === "dark" ? "light" : "dark";
    setPending(true);
    try {
      await fetch("/api/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });
      document.documentElement.setAttribute("data-theme", next);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
      className="p-2 rounded-md hover:bg-surface-hover text-muted disabled:opacity-50"
    >
      {theme === "dark" ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </button>
  );
}
