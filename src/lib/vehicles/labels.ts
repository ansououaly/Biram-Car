import type { FuelType, OfferType, Transmission, VehicleAvailability } from "@/types/domain";

export const FUEL_LABELS: Record<FuelType, string> = {
  petrol: "Essence",
  diesel: "Diesel",
  hybrid: "Hybride",
  electric: "Électrique",
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  manual: "Manuelle",
  automatic: "Automatique",
};

export const OFFER_LABELS: Record<OfferType, string> = {
  rental: "Location",
  sale: "Vente",
  both: "Location et vente",
};

export const AVAILABILITY_LABELS: Record<VehicleAvailability, string> = {
  available: "Disponible",
  rented: "En location",
  sold: "Vendu",
  maintenance: "En maintenance",
  unavailable: "Indisponible",
};
