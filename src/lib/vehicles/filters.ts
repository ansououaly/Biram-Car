import {
  TRANSMISSIONS,
  VEHICLE_AVAILABILITIES,
} from "@/types/domain";
import type { VehicleQuery } from "@/lib/vehicles/queries";

export type CatalogFilters = VehicleQuery;

export function parseCatalogFilters(
  params: Record<string, string | string[] | undefined>,
  fixedOffer?: VehicleQuery["offer"],
): CatalogFilters {
  const requested = firstParam(params.offre);

  return {
    offer:
      fixedOffer ??
      (requested === "location" ? "rental" : requested === "vente" ? "sale" : undefined),
    query: firstParam(params.q),
    brand: firstParam(params.marque),
    category: firstParam(params.categorie),
    transmission: oneOf(firstParam(params.transmission), TRANSMISSIONS),
    availability: oneOf(firstParam(params.disponibilite), VEHICLE_AVAILABILITIES),
    minPrice: parsePrice(firstParam(params.prixMin)),
    maxPrice: parsePrice(firstParam(params.prixMax)),
  };
}

export function filtersToSearchParams(filters: CatalogFilters, includeOffer: boolean) {
  const params = new URLSearchParams();

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (includeOffer && filters.offer === "rental") {
    params.set("offre", "location");
  }

  if (includeOffer && filters.offer === "sale") {
    params.set("offre", "vente");
  }

  if (filters.brand) {
    params.set("marque", filters.brand);
  }

  if (filters.category) {
    params.set("categorie", filters.category);
  }

  if (filters.transmission) {
    params.set("transmission", filters.transmission);
  }

  if (filters.availability) {
    params.set("disponibilite", filters.availability);
  }

  if (filters.minPrice != null) {
    params.set("prixMin", String(filters.minPrice));
  }

  if (filters.maxPrice != null) {
    params.set("prixMax", String(filters.maxPrice));
  }

  return params;
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function oneOf<T extends string>(value: string, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

function parsePrice(value: string) {
  if (!value.trim()) {
    return undefined;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return undefined;
  }

  return Math.round(amount);
}
