import type {
  ExpenseCategory,
  FuelType,
  OfferType,
  PaymentKind,
  PaymentStatus,
  RentalStatus,
  SaleStatus,
  Transmission,
  VehicleAvailability,
} from "@/types/domain";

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

export const RENTAL_STATUS_LABELS: Record<RentalStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée",
};

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  new: "Nouvelle",
  contacted: "Contactée",
  negotiation: "Négociation",
  sold: "Vendue",
  cancelled: "Annulée",
};

export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  rental: "Location",
  sale: "Vente",
  other: "Autre",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "En attente",
  paid: "Payé",
  refunded: "Remboursé",
  cancelled: "Annulé",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  maintenance: "Maintenance",
  insurance: "Assurance",
  fuel: "Carburant",
  tax: "Taxe",
  other: "Autre",
};
