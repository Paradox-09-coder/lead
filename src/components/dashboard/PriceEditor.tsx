"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";

// Admin-only form on the "Tariflar" page: one USD price per term, saved together.
export function PriceEditor({
  prices,
  labels,
}: {
  prices: Record<number, number>;
  labels: { title: string; hint: string; save: string; saved: string; plans: Record<number, string> };
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(Object.entries(prices).map(([months, price]) => [months, String(price)])),
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prices: Object.fromEntries(Object.entries(values).map(([m, v]) => [m, Number(v)])) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({ ok: false, text: data?.error ?? `Xato (${res.status})` });
      } else {
        setMessage({ ok: true, text: labels.saved });
        router.refresh();
      }
    } catch {
      setMessage({ ok: false, text: "Tarmoq xatosi" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="panel mt-6 max-w-6xl p-5">
      <div className="flex items-center gap-2">
        <Pencil className="size-4 text-primary" />
        <h2 className="font-semibold">{labels.title}</h2>
      </div>
      <p className="mt-1 text-sm text-muted">{labels.hint}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Object.keys(prices).map((months) => (
          <label key={months} className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{labels.plans[Number(months)]}</span>
            <span className="flex items-center rounded-md border border-border bg-surface focus-within:border-primary">
              <span className="pl-3 text-muted">$</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={values[Number(months)] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [months]: e.target.value }))}
                className="w-full bg-transparent px-2 py-2 outline-none tabular-nums"
              />
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? "…" : labels.save}
        </button>
        {message && <span className={`text-sm ${message.ok ? "text-success" : "text-red-500"}`}>{message.text}</span>}
      </div>
    </form>
  );
}
