"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import type { AdminRentalFilters } from "@/lib/admin/queries";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import { RENTAL_STATUSES } from "@/types/domain";

export function ReservationFilters({
  filters,
  preserved,
}: {
  filters: AdminRentalFilters;
  preserved?: { view?: string; month?: string };
}) {
  const router = useRouter();
  const formKey = [filters.query, filters.status, filters.from, filters.to].join("|");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [name, value] of data.entries()) {
      if (typeof value === "string" && value.trim() !== "") {
        params.set(name, value.trim());
      }
    }

    if (preserved?.view) {
      params.set("view", preserved.view);
    }

    if (preserved?.month) {
      params.set("month", preserved.month);
    }

    const query = params.toString();
    router.push(query ? `/admin/reservations?${query}` : "/admin/reservations");
  }

  return (
    <form data-browse="" key={formKey} onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:grid-cols-2 lg:grid-cols-4">
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="q">
          Client ou véhicule
        </label>
        <input id="q" name="q" defaultValue={filters.query ?? ""} className={controlClass} />
      </div>
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="status">
          Statut
        </label>
        <select id="status" name="status" defaultValue={filters.status ?? ""} className={controlClass}>
          <option value="">Tous</option>
          {RENTAL_STATUSES.map((status) => (
            <option key={status} value={status}>
              {RENTAL_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="from">
          Du
        </label>
        <input id="from" name="from" type="date" defaultValue={filters.from ?? ""} className={controlClass} />
      </div>
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="to">
          Au
        </label>
        <input id="to" name="to" type="date" defaultValue={filters.to ?? ""} className={controlClass} />
      </div>
      <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
        <button type="submit" className="h-11 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          Filtrer
        </button>
        <button
          type="button"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          onClick={() => {
            const params = new URLSearchParams();

            if (preserved?.view) {
              params.set("view", preserved.view);
            }

            if (preserved?.month) {
              params.set("month", preserved.month);
            }

            const query = params.toString();
            router.push(query ? `/admin/reservations?${query}` : "/admin/reservations");
          }}
        >
          Effacer
        </button>
      </div>
    </form>
  );
}
