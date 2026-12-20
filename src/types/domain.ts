export const USER_ROLES = ["admin", "agent"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCESS_MODULES = [
  "dashboard",
  "vehicles",
  "maintenance",
  "customers",
  "reservations",
  "sales",
  "payments",
  "expenses",
  "settings",
] as const;
export type AccessModule = (typeof ACCESS_MODULES)[number];

export const ACCESS_LEVELS = ["none", "view", "edit"] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];
export type StaffAccess = Record<AccessModule, AccessLevel>;

export const OFFER_TYPES = ["rental", "sale", "both"] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

export const FUEL_TYPES = ["petrol", "diesel", "hybrid", "electric"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const TRANSMISSIONS = ["manual", "automatic"] as const;
export type Transmission = (typeof TRANSMISSIONS)[number];

export const VEHICLE_AVAILABILITIES = [
  "available",
  "rented",
  "sold",
  "maintenance",
  "unavailable",
] as const;
export type VehicleAvailability = (typeof VEHICLE_AVAILABILITIES)[number];

export const RENTAL_STATUSES = [
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type RentalStatus = (typeof RENTAL_STATUSES)[number];

export const SALE_STATUSES = [
  "new",
  "contacted",
  "negotiation",
  "sold",
  "cancelled",
] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const PAYMENT_KINDS = ["rental", "sale", "other"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "refunded",
  "cancelled",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const EXPENSE_CATEGORIES = [
  "maintenance",
  "insurance",
  "fuel",
  "tax",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Noms des tables PostgreSQL. Les colonnes sont en snake_case. */
export const TABLE_NAMES = [
  "profiles",
  "vehicles",
  "vehicle_images",
  "customers",
  "rental_requests",
  "sale_inquiries",
  "payments",
  "expenses",
  "maintenance_records",
  "app_settings",
  "contact_messages",
] as const;

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  email: string;
  access: StaffAccess;
  created_at: string;
};

export type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  mileage: number;
  description: string;
  rental_price_per_day: number | null;
  sale_price: number | null;
  availability: VehicleAvailability;
  offer_type: OfferType;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type VehicleImage = {
  id: string;
  vehicle_id: string;
  storage_path: string;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
};

export type Customer = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
};

export type RentalRequest = {
  id: string;
  vehicle_id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  status: RentalStatus;
  message: string | null;
  contract_version: string | null;
  contract_accepted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SaleInquiry = {
  id: string;
  vehicle_id: string;
  customer_id: string;
  status: SaleStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  kind: PaymentKind;
  amount: number;
  status: PaymentStatus;
  rental_request_id: string | null;
  sale_inquiry_id: string | null;
  paid_at: string | null;
  created_at: string;
};

export type Expense = {
  id: string;
  category: ExpenseCategory;
  amount: number;
  label: string;
  spent_at: string;
  vehicle_id: string | null;
  created_at: string;
};

export type MaintenanceRecord = {
  id: string;
  vehicle_id: string;
  title: string;
  description: string | null;
  cost: number | null;
  performed_at: string;
  created_at: string;
};

export type ContactMessage = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
};

export type AppSettings = {
  id: string;
  company_name: string;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  address: string | null;
  about: string | null;
  updated_at: string;
};

/** Agrégats calculés en base. Aucune valeur par défaut n'est fournie ici. */
export type DashboardStats = {
  total_vehicles: number;
  available_vehicles: number;
  rented_vehicles: number;
  sold_vehicles: number;
  pending_rentals: number;
  rental_revenue: number;
  sale_revenue: number;
  total_expenses: number;
  estimated_profit: number;
};

export type MonthlyRevenuePoint = {
  month: string;
  rental_revenue: number;
  sale_revenue: number;
};
