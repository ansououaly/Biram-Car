"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";

export function CustomerFilters({ query }: { query?: string }) {
  const router = useRouter();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.push(value ? `/admin/clients?q=${encodeURIComponent(value)}` : "/admin/clients");
  }

  return (
    <form data-browse="" key={query ?? ""} onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:grid-cols-[1fr_auto]">
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="q">
          Nom, e-mail ou téléphone
        </label>
        <input id="q" name="q" defaultValue={query ?? ""} className={controlClass} />
      </div>
      <div className="flex items-end gap-3">
        <button type="submit" className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          Rechercher
        </button>
        <button
          type="button"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          onClick={() => router.push("/admin/clients")}
        >
          Effacer
        </button>
      </div>
    </form>
  );
}
