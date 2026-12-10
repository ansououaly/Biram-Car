"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import type { AdminVehicleFilters } from "@/lib/admin/queries";
import { AVAILABILITY_LABELS, OFFER_LABELS, TRANSMISSION_LABELS } from "@/lib/vehicles/labels";
import { OFFER_TYPES, TRANSMISSIONS, VEHICLE_AVAILABILITIES } from "@/types/domain";

export function VehicleListFilters({ filters }: { filters: AdminVehicleFilters }) {
  const router = useRouter();
  const formKey = [
    filters.query,
    filters.category,
    filters.offer,
    filters.transmission,
    filters.availability,
    filters.published,
  ].join("|");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [name, value] of data.entries()) {
      if (typeof value === "string" && value.trim() !== "") {
        params.set(name, value.trim());
      }
    }

    const query = params.toString();
    router.push(query ? `/admin/vehicules?${query}` : "/admin/vehicules");
  }

  return (
    <form data-browse="" key={formKey} onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:grid-cols-2 lg:grid-cols-3">
      <TextField label="Recherche" name="q" defaultValue={filters.query} />
      <TextField label="Catégorie" name="category" defaultValue={filters.category} />
      <SelectField
        label="Offre"
        name="offer"
        value={filters.offer ?? ""}
        options={[["", "Toutes"], ...OFFER_TYPES.map((value) => [value, OFFER_LABELS[value]] as [string, string])]}
      />
      <SelectField
        label="Transmission"
        name="transmission"
        value={filters.transmission ?? ""}
        options={[["", "Toutes"], ...TRANSMISSIONS.map((value) => [value, TRANSMISSION_LABELS[value]] as [string, string])]}
      />
      <SelectField
        label="Disponibilité"
        name="availability"
        value={filters.availability ?? ""}
        options={[
          ["", "Toutes"],
          ...VEHICLE_AVAILABILITIES.map((value) => [value, AVAILABILITY_LABELS[value]] as [string, string]),
        ]}
      />
      <SelectField
        label="Publication"
        name="published"
        value={filters.published === undefined ? "" : String(filters.published)}
        options={[
          ["", "Toutes"],
          ["true", "Publiés"],
          ["false", "Brouillons"],
        ]}
      />
      <div className="flex items-end gap-3">
        <button type="submit" className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          Filtrer
        </button>
        <button
          type="button"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          onClick={() => router.push("/admin/vehicules")}
        >
          Effacer
        </button>
      </div>
    </form>
  );
}

function TextField({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} defaultValue={defaultValue ?? ""} className={controlClass} />
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: [string, string][];
}) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <select id={name} name={name} defaultValue={value} className={controlClass}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue || "all"} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
