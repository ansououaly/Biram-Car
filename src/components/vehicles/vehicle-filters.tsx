"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  AVAILABILITY_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/vehicles/labels";
import { filtersToSearchParams, type CatalogFilters } from "@/lib/vehicles/filters";
import type { FilterOptions } from "@/lib/vehicles/queries";
import { TRANSMISSIONS, VEHICLE_AVAILABILITIES } from "@/types/domain";

const fieldClassName =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function VehicleFilterForm({
  action,
  filters,
  options,
  showOffer,
}: {
  action: string;
  filters: CatalogFilters;
  options: FilterOptions;
  showOffer: boolean;
}) {
  const router = useRouter();
  const active = filtersToSearchParams(filters, showOffer).size > 0;

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [key, value] of data.entries()) {
      if (typeof value === "string" && value.trim() !== "") {
        params.set(key, value.trim());
      }
    }

    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  }

  return (
    <form
      key={filtersToSearchParams(filters, showOffer).toString()}
      action={action}
      className="grid gap-4"
      onSubmit={submitFilters}
    >
      <div className="grid gap-3 md:grid-cols-[1fr_12rem_auto] md:items-end">
        <label className="grid gap-2 text-sm font-medium">
          Marque ou modèle
          <input
            className={fieldClassName}
            name="q"
            defaultValue={filters.query ?? ""}
            placeholder="Ex. Corolla"
            maxLength={60}
          />
        </label>
        {showOffer ? (
          <label className="grid gap-2 text-sm font-medium">
            Offre
            <select
              className={fieldClassName}
              name="offre"
              defaultValue={filters.offer === "rental" ? "location" : filters.offer === "sale" ? "vente" : ""}
            >
              <option value="">Toutes</option>
              <option value="location">Location</option>
              <option value="vente">Vente</option>
            </select>
          </label>
        ) : null}
        <Button type="submit" variant="action" className="w-full md:w-auto">
          Filtrer
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField label="Marque" name="marque" value={filters.brand ?? ""} options={options.brands} />
        <SelectField
          label="Catégorie"
          name="categorie"
          value={filters.category ?? ""}
          options={options.categories}
        />
        <label className="grid gap-2 text-sm font-medium">
          Transmission
          <select className={fieldClassName} name="transmission" defaultValue={filters.transmission ?? ""}>
            <option value="">Toutes</option>
            {TRANSMISSIONS.map((transmission) => (
              <option key={transmission} value={transmission}>
                {TRANSMISSION_LABELS[transmission]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Disponibilité
          <select className={fieldClassName} name="disponibilite" defaultValue={filters.availability ?? ""}>
            <option value="">Toutes</option>
            {VEHICLE_AVAILABILITIES.map((availability) => (
              <option key={availability} value={availability}>
                {AVAILABILITY_LABELS[availability]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {filters.offer === "sale" ? "Prix de vente minimum" : filters.offer === "rental" ? "Prix / jour minimum" : "Prix minimum"}
          <input
            className={fieldClassName}
            name="prixMin"
            type="number"
            min={0}
            inputMode="numeric"
            defaultValue={filters.minPrice ?? ""}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {filters.offer === "sale" ? "Prix de vente maximum" : filters.offer === "rental" ? "Prix / jour maximum" : "Prix maximum"}
          <input
            className={fieldClassName}
            name="prixMax"
            type="number"
            min={0}
            inputMode="numeric"
            defaultValue={filters.maxPrice ?? ""}
          />
        </label>
      </div>
      {active ? (
        <Link href={action} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Effacer les filtres
        </Link>
      ) : null}
    </form>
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
  options: string[];
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <select className={fieldClassName} name={name} defaultValue={value}>
        <option value="">Toutes</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        {value && !options.includes(value) ? <option value={value}>{value}</option> : null}
      </select>
    </label>
  );
}
