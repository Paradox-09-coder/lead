"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  userId: string;
  labels: { m1: string; m3: string; m6: string; m12: string; activate: string; deactivate: string; confirmOff: string };
  isActive: boolean;
}

export function SubscriptionControl({ userId, labels, isActive }: Props) {
  const router = useRouter();
  const [months, setMonths] = useState(1);
  const [pending, setPending] = useState(false);

  async function send(value: number) {
    if (pending) return;
    setPending(true);
    try {
      const res = await fetch(`/api/admin/clients/${userId}/subscription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ months: value }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        alert(data?.error ?? `Xato (${res.status})`);
      }
    } catch {
      alert("Tarmoq xatosi");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap">
      <select
        value={months}
        onChange={(e) => setMonths(Number(e.target.value))}
        className="rounded-md border border-border bg-surface px-2 py-1.5 text-xs"
      >
        <option value={1}>{labels.m1}</option>
        <option value={3}>{labels.m3}</option>
        <option value={6}>{labels.m6}</option>
        <option value={12}>{labels.m12}</option>
      </select>
      <button
        onClick={() => send(months)}
        disabled={pending}
        className="rounded-md px-2.5 py-1.5 text-xs font-medium bg-primary text-white hover:bg-primary-hover transition-colors disabled:opacity-50"
      >
        {labels.activate}
      </button>
      {isActive && (
        <button
          onClick={() => confirm(labels.confirmOff) && send(0)}
          disabled={pending}
          className="rounded-md px-2.5 py-1.5 text-xs font-medium text-muted hover:text-foreground hover:bg-surface-hover transition-colors disabled:opacity-50"
        >
          {labels.deactivate}
        </button>
      )}
    </div>
  );
}
