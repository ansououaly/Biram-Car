import { FULL_ACCESS, normalizeAccess } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signVehicleImagePaths } from "@/lib/vehicles/queries";
import type {
  AppSettings,
  DashboardStats,
  ExpenseCategory,
  MonthlyRevenuePoint,
  OfferType,
  PaymentKind,
  PaymentStatus,
  RentalStatus,
  SaleStatus,
  StaffAccess,
  Transmission,
  Vehicle,
  VehicleAvailability,
} from "@/types/domain";

const READ_ERROR = "Les données n'ont pas pu être lues.";
const LIST_LIMIT = 100;

export type AdminList<T> = {
  ok: true;
  rows: T[];
  total: number;
} | {
  ok: false;
  message: string;
};

type StaffClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function asNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

export async function getDashboardOverview(): Promise<
  | { ok: true; stats: DashboardStats; months: MonthlyRevenuePoint[] }
  | { ok: false; message: string }
> {
  const supabase = await createSupabaseServerClient();
  const [statsResult, monthsResult] = await Promise.all([
    supabase.from("dashboard_stats").select("*").maybeSingle(),
    supabase
      .from("monthly_revenue")
      .select("month, rental_revenue, sale_revenue")
      .order("month", { ascending: true }),
  ]);

  if (statsResult.error || monthsResult.error || !statsResult.data) {
    return { ok: false, message: "Les indicateurs n'ont pas pu être calculés." };
  }

  const stats = statsResult.data;

  return {
    ok: true,
    stats: {
      total_vehicles: asNumber(stats.total_vehicles),
      available_vehicles: asNumber(stats.available_vehicles),
      rented_vehicles: asNumber(stats.rented_vehicles),
      sold_vehicles: asNumber(stats.sold_vehicles),
      pending_rentals: asNumber(stats.pending_rentals),
      rental_revenue: asNumber(stats.rental_revenue),
      sale_revenue: asNumber(stats.sale_revenue),
      total_expenses: asNumber(stats.total_expenses),
      estimated_profit: asNumber(stats.estimated_profit),
    },
    months: (monthsResult.data ?? []).map((point) => ({
      month: point.month,
      rental_revenue: asNumber(point.rental_revenue),
      sale_revenue: asNumber(point.sale_revenue),
    })),
  };
}

export type AdminVehicleRow = {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  offer_type: OfferType;
  availability: VehicleAvailability;
  rental_price_per_day: number | null;
  sale_price: number | null;
  published: boolean;
  coverUrl: string | null;
};

export type AdminVehicleFilters = {
  query?: string;
  category?: string;
  offer?: OfferType;
  transmission?: Transmission;
  availability?: VehicleAvailability;
  published?: boolean;
};

export async function listAdminVehicles(
  filters: AdminVehicleFilters = {},
): Promise<AdminList<AdminVehicleRow>> {
  const supabase = await createSupabaseServerClient();
  let request = supabase
    .from("vehicles")
    .select(
      "id, brand, model, year, category, offer_type, availability, rental_price_per_day, sale_price, published",
      { count: "exact" },
    );

  const query = sanitizeSearch(filters.query ?? "");

  if (query) {
    request = request.or(`brand.ilike.%${query}%,model.ilike.%${query}%`);
  }

  const category = sanitizeSearch(filters.category ?? "");

  if (category) {
    request = request.ilike("category", `%${category}%`);
  }

  if (filters.offer) {
    request = request.eq("offer_type", filters.offer);
  }

  if (filters.transmission) {
    request = request.eq("transmission", filters.transmission);
  }

  if (filters.availability) {
    request = request.eq("availability", filters.availability);
  }

  if (filters.published !== undefined) {
    request = request.eq("published", filters.published);
  }

  const { data, error, count } = await request
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const covers = await vehicleCoverUrls(
    supabase,
    data.map((row) => row.id),
  );

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => ({
      ...row,
      coverUrl: covers.get(row.id) ?? null,
    })),
  };
}

async function vehicleCoverUrls(supabase: StaffClient, vehicleIds: string[]) {
  const covers = new Map<string, string>();

  if (vehicleIds.length === 0) {
    return covers;
  }

  const { data, error } = await supabase
    .from("vehicle_images")
    .select("vehicle_id, storage_path, is_cover, sort_order")
    .in("vehicle_id", vehicleIds);

  if (error || !data) {
    return covers;
  }

  const chosen = new Map<string, { storage_path: string; is_cover: boolean; sort_order: number }>();

  for (const image of data) {
    const current = chosen.get(image.vehicle_id);

    if (
      !current ||
      (image.is_cover && !current.is_cover) ||
      (image.is_cover === current.is_cover && image.sort_order < current.sort_order)
    ) {
      chosen.set(image.vehicle_id, image);
    }
  }

  const signed = await signVehicleImagePaths(
    supabase,
    [...chosen.values()].map((image) => image.storage_path),
  );

  for (const [vehicleId, image] of chosen) {
    const url = signed.get(image.storage_path);

    if (url) {
      covers.set(vehicleId, url);
    }
  }

  return covers;
}

export type AdminVehicleImage = {
  id: string;
  url: string;
  isCover: boolean;
  sortOrder: number;
};

export async function getAdminVehicle(id: string): Promise<
  | { ok: true; vehicle: Vehicle; images: AdminVehicleImage[] }
  | { ok: false; status: "missing" | "unavailable" }
> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("vehicles").select("*").eq("id", id).maybeSingle();

  if (error) {
    return { ok: false, status: "unavailable" };
  }

  if (!data) {
    return { ok: false, status: "missing" };
  }

  const imagesResult = await supabase
    .from("vehicle_images")
    .select("id, storage_path, is_cover, sort_order")
    .eq("vehicle_id", id)
    .order("sort_order", { ascending: true });

  if (imagesResult.error) {
    return { ok: false, status: "unavailable" };
  }

  const rows = imagesResult.data ?? [];
  const signed = await signVehicleImagePaths(
    supabase,
    rows.map((image) => image.storage_path),
  );

  return {
    ok: true,
    vehicle: data,
    images: rows.map((image) => ({
      id: image.id,
      url: signed.get(image.storage_path) ?? "",
      isCover: image.is_cover,
      sortOrder: image.sort_order,
    })),
  };
}

function sanitizeSearch(value: string) {
  return value.replace(/[%_,()*\\]/g, " ").trim().slice(0, 60);
}

async function matchingPartyIds(supabase: StaffClient, query: string) {
  const [customers, vehicles] = await Promise.all([
    supabase
      .from("customers")
      .select("id")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
      .limit(100),
    supabase.from("vehicles").select("id").or(`brand.ilike.%${query}%,model.ilike.%${query}%`).limit(100),
  ]);

  if (customers.error || vehicles.error || !customers.data || !vehicles.data) {
    return null;
  }

  return {
    customerIds: customers.data.map((row) => row.id),
    vehicleIds: vehicles.data.map((row) => row.id),
  };
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export type AdminRentalRow = {
  id: string;
  vehicleId: string;
  customerId: string;
  vehicle: string;
  customer: string;
  startDate: string;
  endDate: string;
  status: RentalStatus;
  createdAt: string;
};

export type AdminRentalFilters = {
  query?: string;
  status?: RentalStatus;
  from?: string;
  to?: string;
};

export async function listAdminRentals(filters: AdminRentalFilters = {}): Promise<AdminList<AdminRentalRow>> {
  const supabase = await createSupabaseServerClient();
  let request = supabase
    .from("rental_requests")
    .select("id, vehicle_id, customer_id, start_date, end_date, status, created_at", { count: "exact" });

  if (filters.status) {
    request = request.eq("status", filters.status);
  }

  if (filters.from) {
    request = request.gte("end_date", filters.from);
  }

  if (filters.to) {
    request = request.lte("start_date", filters.to);
  }

  const query = sanitizeSearch(filters.query ?? "");

  if (query) {
    const parties = await matchingPartyIds(supabase, query);

    if (!parties) {
      return { ok: false, message: READ_ERROR };
    }

    if (parties.customerIds.length === 0 && parties.vehicleIds.length === 0) {
      return { ok: true, rows: [], total: 0 };
    }

    const clauses = [
      parties.customerIds.length > 0 ? `customer_id.in.(${parties.customerIds.join(",")})` : "",
      parties.vehicleIds.length > 0 ? `vehicle_id.in.(${parties.vehicleIds.join(",")})` : "",
    ].filter(Boolean);

    request = request.or(clauses.join(","));
  }

  const { data, error, count } = await request.order("created_at", { ascending: false }).limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const names = await relatedNames(
    supabase,
    data.map((row) => row.vehicle_id),
    data.map((row) => row.customer_id),
  );

  if (!names) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id,
      vehicleId: row.vehicle_id,
      customerId: row.customer_id,
      vehicle: names.vehicles.get(row.vehicle_id) ?? "Véhicule inconnu",
      customer: names.customers.get(row.customer_id) ?? "Client inconnu",
      startDate: row.start_date,
      endDate: row.end_date,
      status: row.status,
      createdAt: row.created_at,
    })),
  };
}

export type RentalCounts = {
  total: number;
  pending: number;
  confirmed: number;
  inProgress: number;
  completed: number;
  cancelled: number;
};

export async function getRentalCounts(): Promise<{ ok: true; counts: RentalCounts } | { ok: false; message: string }> {
  const supabase = await createSupabaseServerClient();
  const statuses = ["pending", "confirmed", "in_progress", "completed", "cancelled"] as const;
  const results = await Promise.all(
    statuses.map((status) =>
      supabase.from("rental_requests").select("id", { count: "exact", head: true }).eq("status", status),
    ),
  );

  if (results.some((result) => result.error || result.count === null)) {
    return { ok: false, message: READ_ERROR };
  }

  const [pending, confirmed, inProgress, completed, cancelled] = results.map((result) => result.count ?? 0);

  return {
    ok: true,
    counts: {
      total: pending + confirmed + inProgress + completed + cancelled,
      pending,
      confirmed,
      inProgress,
      completed,
      cancelled,
    },
  };
}

export type AdminReservationDetail = {
  id: string;
  status: RentalStatus;
  startDate: string;
  endDate: string;
  message: string | null;
  createdAt: string;
  vehicleId: string;
  vehicle: string;
  vehicleAvailability: VehicleAvailability | null;
  customerId: string;
  customer: string;
  email: string;
  phone: string;
  contractVersion: string | null;
  contractAcceptedAt: string | null;
};

export async function getAdminReservation(id: string): Promise<
  | { ok: true; reservation: AdminReservationDetail }
  | { ok: false; status: "missing" | "unavailable" }
> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("rental_requests")
    .select("id, vehicle_id, customer_id, start_date, end_date, status, message, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return { ok: false, status: "unavailable" };
  }

  if (!data) {
    return { ok: false, status: "missing" };
  }

  const [vehicle, customer] = await Promise.all([
    supabase.from("vehicles").select("brand, model, availability").eq("id", data.vehicle_id).maybeSingle(),
    supabase.from("customers").select("full_name, email, phone").eq("id", data.customer_id).maybeSingle(),
  ]);

  if (vehicle.error || customer.error || !customer.data) {
    return { ok: false, status: "unavailable" };
  }

  return {
    ok: true,
    reservation: {
      id: data.id,
      status: data.status,
      startDate: data.start_date,
      endDate: data.end_date,
      message: data.message,
      createdAt: data.created_at,
      vehicleId: data.vehicle_id,
      vehicle: vehicle.data ? `${vehicle.data.brand} ${vehicle.data.model}` : "Véhicule inconnu",
      vehicleAvailability: vehicle.data?.availability ?? null,
      customerId: data.customer_id,
      customer: customer.data.full_name,
      email: customer.data.email,
      phone: customer.data.phone,
      ...(await rentalContractAcceptance(supabase, data.id)),
    },
  };
}

export async function getRecordedRentalContract(id: string): Promise<
  | {
      ok: true;
      reservation: {
        id: string;
        customer: string;
        email: string;
        phone: string;
        vehicle: string;
        startDate: string;
        endDate: string;
        dailyPrice: number | null;
        acceptedAt: string;
        version: string;
      };
    }
  | { ok: false; status: "missing" | "unavailable" | "unaccepted" | "not_ready" }
> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();
  const rental = await supabase
    .from("rental_requests")
    .select("id, vehicle_id, customer_id, start_date, end_date, contract_version, contract_accepted_at")
    .eq("id", id)
    .maybeSingle();

  if (rental.error) {
    const missingColumn = /contract_version|contract_accepted_at|schema cache/i.test(rental.error.message);
    return { ok: false, status: missingColumn ? "not_ready" : "unavailable" };
  }

  if (!rental.data) {
    return { ok: false, status: "missing" };
  }

  if (!rental.data.contract_accepted_at || !rental.data.contract_version) {
    return { ok: false, status: "unaccepted" };
  }

  const [vehicle, customer] = await Promise.all([
    supabase
      .from("vehicles")
      .select("brand, model, year, rental_price_per_day")
      .eq("id", rental.data.vehicle_id)
      .maybeSingle(),
    supabase.from("customers").select("full_name, email, phone").eq("id", rental.data.customer_id).maybeSingle(),
  ]);

  if (vehicle.error || customer.error || !vehicle.data || !customer.data) {
    return { ok: false, status: "unavailable" };
  }

  return {
    ok: true,
    reservation: {
      id: rental.data.id,
      customer: customer.data.full_name,
      email: customer.data.email,
      phone: customer.data.phone,
      vehicle: `${vehicle.data.brand} ${vehicle.data.model} · ${vehicle.data.year}`,
      startDate: rental.data.start_date,
      endDate: rental.data.end_date,
      dailyPrice: vehicle.data.rental_price_per_day,
      acceptedAt: rental.data.contract_accepted_at,
      version: rental.data.contract_version,
    },
  };
}

export async function getRentalContractDossier(id: string): Promise<
  | {
      ok: true;
      dossier: {
        id: string;
        customer: string;
        email: string;
        phone: string;
        vehicle: string;
        startDate: string;
        endDate: string;
        dailyPrice: number | null;
        acceptedAt: string;
        version: string;
      };
    }
  | { ok: false; status: "missing" | "unavailable" | "unaccepted" | "not_ready" }
> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();
  const rental = await supabase
    .from("rental_requests")
    .select("id, vehicle_id, customer_id, start_date, end_date, contract_version, contract_accepted_at")
    .eq("id", id)
    .maybeSingle();

  if (rental.error) {
    const missingColumn = /contract_version|contract_accepted_at|42703/i.test(rental.error.message);
    return { ok: false, status: missingColumn ? "not_ready" : "unavailable" };
  }

  if (!rental.data) {
    return { ok: false, status: "missing" };
  }

  if (!rental.data.contract_accepted_at || !rental.data.contract_version) {
    return { ok: false, status: "unaccepted" };
  }

  const [vehicle, customer] = await Promise.all([
    supabase.from("vehicles").select("brand, model, year, rental_price_per_day").eq("id", rental.data.vehicle_id).maybeSingle(),
    supabase.from("customers").select("full_name, email, phone").eq("id", rental.data.customer_id).maybeSingle(),
  ]);

  if (vehicle.error || customer.error || !customer.data || !vehicle.data) {
    return { ok: false, status: "unavailable" };
  }

  return {
    ok: true,
    dossier: {
      id: rental.data.id,
      customer: customer.data.full_name,
      email: customer.data.email,
      phone: customer.data.phone,
      vehicle: `${vehicle.data.brand} ${vehicle.data.model} ${vehicle.data.year}`,
      startDate: rental.data.start_date,
      endDate: rental.data.end_date,
      dailyPrice: vehicle.data.rental_price_per_day,
      acceptedAt: rental.data.contract_accepted_at,
      version: rental.data.contract_version,
    },
  };
}

async function rentalContractAcceptance(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  id: string,
) {
  const acceptance = await supabase
    .from("rental_requests")
    .select("contract_version, contract_accepted_at")
    .eq("id", id)
    .maybeSingle();

  if (acceptance.error || !acceptance.data) {
    return { contractVersion: null, contractAcceptedAt: null };
  }

  return {
    contractVersion: acceptance.data.contract_version,
    contractAcceptedAt: acceptance.data.contract_accepted_at,
  };
}

export type AdminCustomerDetail = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  reservations: AdminRentalRow[];
  sales: { id: string; vehicle: string; status: SaleStatus }[];
};

export async function getAdminCustomer(id: string): Promise<
  | { ok: true; customer: AdminCustomerDetail }
  | { ok: false; status: "missing" | "unavailable" }
> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("customers")
    .select("id, full_name, email, phone, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return { ok: false, status: "unavailable" };
  }

  if (!data) {
    return { ok: false, status: "missing" };
  }

  const [history, sales] = await Promise.all([
    supabase
      .from("rental_requests")
      .select("id, vehicle_id, customer_id, start_date, end_date, status, created_at")
      .eq("customer_id", data.id)
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("sale_inquiries")
      .select("id, vehicle_id, status")
      .eq("customer_id", data.id)
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT),
  ]);

  if (history.error || !history.data || sales.error || !sales.data) {
    return { ok: false, status: "unavailable" };
  }

  const names = await vehicleNameMap(supabase, [
    ...history.data.map((row) => row.vehicle_id),
    ...sales.data.map((row) => row.vehicle_id),
  ]);

  if (!names) {
    return { ok: false, status: "unavailable" };
  }

  return {
    ok: true,
    customer: {
      id: data.id,
      fullName: data.full_name,
      email: data.email,
      phone: data.phone,
      createdAt: data.created_at,
      reservations: history.data.map((row) => ({
        id: row.id,
        vehicleId: row.vehicle_id,
        customerId: row.customer_id,
        vehicle: names.get(row.vehicle_id) ?? "Véhicule inconnu",
        customer: data.full_name,
        startDate: row.start_date,
        endDate: row.end_date,
        status: row.status,
        createdAt: row.created_at,
      })),
      sales: sales.data.map((row) => ({
        id: row.id,
        vehicle: names.get(row.vehicle_id) ?? "Véhicule inconnu",
        status: row.status,
      })),
    },
  };
}

export type AdminSaleRow = {
  id: string;
  vehicle: string;
  customer: string;
  status: SaleStatus;
};

export async function listAdminSales(): Promise<AdminList<AdminSaleRow>> {
  const supabase = await createSupabaseServerClient();
  const { data, error, count } = await supabase
    .from("sale_inquiries")
    .select("id, vehicle_id, customer_id, status", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const names = await relatedNames(
    supabase,
    data.map((row) => row.vehicle_id),
    data.map((row) => row.customer_id),
  );

  if (!names) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id,
      vehicle: names.vehicles.get(row.vehicle_id) ?? "Véhicule inconnu",
      customer: names.customers.get(row.customer_id) ?? "Client inconnu",
      status: row.status,
    })),
  };
}

export type AdminCustomerRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
};

export async function listAdminCustomers(query = ""): Promise<AdminList<AdminCustomerRow>> {
  const supabase = await createSupabaseServerClient();
  let request = supabase.from("customers").select("id, full_name, email, phone, created_at", { count: "exact" });
  const search = sanitizeSearch(query);

  if (search) {
    request = request.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);
  }

  const { data, error, count } = await request.order("created_at", { ascending: false }).limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  return { ok: true, rows: data, total: count ?? data.length };
}

export type AdminPaymentRow = {
  id: string;
  kind: PaymentKind;
  amount: number;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  party: string;
};

export async function listAdminPayments(): Promise<AdminList<AdminPaymentRow>> {
  const supabase = await createSupabaseServerClient();
  const { data, error, count } = await supabase
    .from("payments")
    .select("id, kind, amount, status, paid_at, created_at, rental_request_id, sale_inquiry_id", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const parties = await paymentParties(supabase, data);

  if (!parties) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    rows: data.map((row) => ({
      id: row.id,
      kind: row.kind,
      amount: row.amount,
      status: row.status,
      paid_at: row.paid_at,
      created_at: row.created_at,
      party: parties.get(row.rental_request_id ?? row.sale_inquiry_id ?? "") ?? "Sans dossier",
    })),
    total: count ?? data.length,
  };
}

export type PaymentBalance = "unpaid" | "partial" | "settled" | "unknown";

export type PaymentInstallment = {
  id: string;
  amount: number;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
  counted: boolean;
  cumulative: number | null;
  remaining: number | null;
};

export type PaymentFollowUp = {
  id: string;
  kind: "rental" | "sale";
  customer: string;
  vehicle: string;
  status: RentalStatus | SaleStatus;
  startDate: string | null;
  endDate: string | null;
  dailyPrice: number | null;
  days: number | null;
  expected: number | null;
  received: number;
  balance: PaymentBalance;
  installments: PaymentInstallment[];
};

const DUE_RENTAL_STATUSES = ["confirmed", "in_progress", "completed"] as const;
const DUE_SALE_STATUSES = ["negotiation", "sold"] as const;

export async function listPaymentFollowUp(): Promise<
  AdminList<PaymentFollowUp> & { unlinked?: AdminPaymentRow[] }
> {
  const supabase = await createSupabaseServerClient();
  const [rentalsResult, salesResult, paymentsResult] = await Promise.all([
    supabase
      .from("rental_requests")
      .select("id, vehicle_id, customer_id, start_date, end_date, status")
      .in("status", [...DUE_RENTAL_STATUSES])
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("sale_inquiries")
      .select("id, vehicle_id, customer_id, status")
      .in("status", [...DUE_SALE_STATUSES])
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("payments")
      .select("id, amount, status, paid_at, created_at, rental_request_id, sale_inquiry_id")
      .order("created_at", { ascending: true })
      .limit(LIST_LIMIT),
  ]);

  if (rentalsResult.error || salesResult.error || paymentsResult.error) {
    return { ok: false, message: READ_ERROR };
  }

  const rentals = [...(rentalsResult.data ?? [])];
  const sales = [...(salesResult.data ?? [])];
  const payments = paymentsResult.data ?? [];
  const rentalIds = new Set(rentals.map((row) => row.id));
  const saleIds = new Set(sales.map((row) => row.id));
  const extraRentalIds = payments.flatMap((row) =>
    row.rental_request_id && !rentalIds.has(row.rental_request_id) ? [row.rental_request_id] : [],
  );
  const extraSaleIds = payments.flatMap((row) =>
    row.sale_inquiry_id && !saleIds.has(row.sale_inquiry_id) ? [row.sale_inquiry_id] : [],
  );

  if (extraRentalIds.length > 0) {
    const extra = await supabase
      .from("rental_requests")
      .select("id, vehicle_id, customer_id, start_date, end_date, status")
      .in("id", extraRentalIds);

    if (extra.error) {
      return { ok: false, message: READ_ERROR };
    }

    rentals.push(...(extra.data ?? []));
  }

  if (extraSaleIds.length > 0) {
    const extra = await supabase
      .from("sale_inquiries")
      .select("id, vehicle_id, customer_id, status")
      .in("id", extraSaleIds);

    if (extra.error) {
      return { ok: false, message: READ_ERROR };
    }

    sales.push(...(extra.data ?? []));
  }

  const vehicleIds = [...rentals.map((row) => row.vehicle_id), ...sales.map((row) => row.vehicle_id)];
  const customerIds = [...rentals.map((row) => row.customer_id), ...sales.map((row) => row.customer_id)];
  const [names, prices] = await Promise.all([
    relatedNames(supabase, vehicleIds, customerIds),
    vehiclePriceMap(supabase, vehicleIds),
  ]);

  if (!names || !prices) {
    return { ok: false, message: READ_ERROR };
  }

  const paymentsByRental = groupPayments(payments, "rental_request_id");
  const paymentsBySale = groupPayments(payments, "sale_inquiry_id");
  const rows: PaymentFollowUp[] = [
    ...rentals.map((row) => {
      const price = prices.get(row.vehicle_id);
      const days = inclusiveDays(row.start_date, row.end_date);
      const daily = price?.rental_price_per_day ?? null;
      const expected = daily == null || days == null ? null : daily * days;

      return followUpRow({
        id: row.id,
        kind: "rental",
        customer: names.customers.get(row.customer_id) ?? "Client inconnu",
        vehicle: names.vehicles.get(row.vehicle_id) ?? "Véhicule inconnu",
        status: row.status,
        startDate: row.start_date,
        endDate: row.end_date,
        dailyPrice: daily,
        days,
        expected,
        payments: paymentsByRental.get(row.id) ?? [],
      });
    }),
    ...sales.map((row) =>
      followUpRow({
        id: row.id,
        kind: "sale",
        customer: names.customers.get(row.customer_id) ?? "Client inconnu",
        vehicle: names.vehicles.get(row.vehicle_id) ?? "Véhicule inconnu",
        status: row.status,
        startDate: null,
        endDate: null,
        dailyPrice: null,
        days: null,
        expected: prices.get(row.vehicle_id)?.sale_price ?? null,
        payments: paymentsBySale.get(row.id) ?? [],
      }),
    ),
  ];

  rows.sort((left, right) => balanceOrder(left.balance) - balanceOrder(right.balance));
  const unlinked = payments
    .filter((row) => !row.rental_request_id && !row.sale_inquiry_id)
    .map((row) => ({
      id: row.id,
      kind: "other" as const,
      amount: row.amount,
      status: row.status,
      paid_at: row.paid_at,
      created_at: row.created_at,
      party: "Sans dossier",
    }));

  return { ok: true, rows, unlinked, total: rows.length };
}

export type AdminExpenseRow = {
  id: string;
  category: ExpenseCategory;
  amount: number;
  label: string;
  spent_at: string;
  vehicle: string | null;
};

export async function listAdminExpenses(): Promise<AdminList<AdminExpenseRow>> {
  const supabase = await createSupabaseServerClient();
  const { data, error, count } = await supabase
    .from("expenses")
    .select("id, category, amount, label, spent_at, vehicle_id", { count: "exact" })
    .order("spent_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const vehicleIds = data.flatMap((row) => (row.vehicle_id ? [row.vehicle_id] : []));
  const vehicles = await vehicleNameMap(supabase, vehicleIds);

  if (!vehicles) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id,
      category: row.category,
      amount: row.amount,
      label: row.label,
      spent_at: row.spent_at,
      vehicle: row.vehicle_id ? (vehicles.get(row.vehicle_id) ?? "Véhicule inconnu") : null,
    })),
  };
}

export type AdminMaintenanceRow = {
  id: string;
  vehicleId: string;
  vehicle: string;
  coverUrl: string | null;
  title: string;
  description: string | null;
  cost: number | null;
  performed_at: string;
};

export async function listAdminMaintenance(): Promise<AdminList<AdminMaintenanceRow>> {
  const supabase = await createSupabaseServerClient();
  const { data, error, count } = await supabase
    .from("maintenance_records")
    .select("id, vehicle_id, title, description, cost, performed_at", { count: "exact" })
    .order("performed_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  const vehicleIds = data.map((row) => row.vehicle_id);
  const [vehicles, covers] = await Promise.all([
    vehicleNameMap(supabase, vehicleIds),
    vehicleCoverUrls(supabase, vehicleIds),
  ]);

  if (!vehicles) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id,
      vehicleId: row.vehicle_id,
      vehicle: vehicles.get(row.vehicle_id) ?? "Véhicule inconnu",
      coverUrl: covers.get(row.vehicle_id) ?? null,
      title: row.title,
      description: row.description,
      cost: row.cost,
      performed_at: row.performed_at,
    })),
  };
}

export type AdminUserRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: "admin" | "agent";
  access: StaffAccess;
  created_at: string;
};

export async function listAdminUsers(): Promise<AdminList<AdminUserRow> & { rightsReady?: boolean }> {
  const supabase = await createSupabaseServerClient();
  const listed = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, role, access, created_at", { count: "exact" })
    .order("created_at", { ascending: true })
    .limit(LIST_LIMIT);
  const rightsReady = !listed.error;
  const fallback = listed.error
    ? await supabase
        .from("profiles")
        .select("id, full_name, email, phone, role, created_at", { count: "exact" })
        .order("created_at", { ascending: true })
        .limit(LIST_LIMIT)
    : null;
  const result = fallback ?? listed;

  if (result.error || !result.data) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    rightsReady,
    total: result.count ?? result.data.length,
    rows: result.data.map((row) => ({
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      created_at: row.created_at,
      access: "access" in row ? normalizeAccess(row.access) : FULL_ACCESS,
    })),
  };
}

export async function getAppSettings(): Promise<
  | { ok: true; settings: AppSettings | null }
  | { ok: false; message: string }
> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_settings")
    .select("id, company_name, phone, email, whatsapp, address, about, updated_at")
    .limit(1)
    .maybeSingle();

  if (error) {
    return { ok: false, message: READ_ERROR };
  }

  return { ok: true, settings: data };
}

export type ReservationPulse = {
  active: number;
  pending: number;
  departuresToday: number;
  returnsToday: number;
};

export async function getReservationPulse(
  today: string,
): Promise<{ ok: true; pulse: ReservationPulse } | { ok: false; message: string }> {
  const supabase = await createSupabaseServerClient();
  const [active, pending, departures, returns] = await Promise.all([
    supabase
      .from("rental_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["confirmed", "in_progress"]),
    supabase.from("rental_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("rental_requests")
      .select("id", { count: "exact", head: true })
      .eq("start_date", today)
      .neq("status", "cancelled"),
    supabase
      .from("rental_requests")
      .select("id", { count: "exact", head: true })
      .eq("end_date", today)
      .neq("status", "cancelled"),
  ]);

  if ([active, pending, departures, returns].some((result) => result.error || result.count === null)) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    pulse: {
      active: active.count ?? 0,
      pending: pending.count ?? 0,
      departuresToday: departures.count ?? 0,
      returnsToday: returns.count ?? 0,
    },
  };
}

export type FleetVehicle = {
  id: string;
  name: string;
  detail: string;
};

export type FleetBooking = {
  id: string;
  vehicleId: string;
  customer: string;
  reference: string;
  startDate: string;
  endDate: string;
  status: RentalStatus;
};

export async function getFleetCalendar(
  monthStart: string,
  monthEnd: string,
): Promise<{ ok: true; vehicles: FleetVehicle[]; bookings: FleetBooking[]; truncated: boolean } | { ok: false; message: string }> {
  const supabase = await createSupabaseServerClient();
  const [fleet, bookings] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id, brand, model, year, category, offer_type")
      .in("offer_type", ["rental", "both"])
      .order("brand", { ascending: true })
      .order("model", { ascending: true })
      .limit(300),
    supabase
      .from("rental_requests")
      .select("id, vehicle_id, customer_id, start_date, end_date, status", { count: "exact" })
      .gte("end_date", monthStart)
      .lte("start_date", monthEnd)
      .order("start_date", { ascending: true })
      .limit(500),
  ]);

  if (fleet.error || !fleet.data || bookings.error || !bookings.data) {
    return { ok: false, message: READ_ERROR };
  }

  const known = new Set(fleet.data.map((vehicle) => vehicle.id));
  const missingIds = [...new Set(bookings.data.map((row) => row.vehicle_id).filter((id) => !known.has(id)))];
  let extra: typeof fleet.data = [];

  if (missingIds.length > 0) {
    const extraResult = await supabase
      .from("vehicles")
      .select("id, brand, model, year, category, offer_type")
      .in("id", missingIds);

    if (extraResult.error || !extraResult.data) {
      return { ok: false, message: READ_ERROR };
    }

    extra = extraResult.data;
  }

  const names = await customerNameMap(
    supabase,
    bookings.data.map((row) => row.customer_id),
  );

  if (!names) {
    return { ok: false, message: READ_ERROR };
  }

  const vehicles = [...fleet.data, ...extra]
    .map((vehicle) => ({
      id: vehicle.id,
      name: `${vehicle.brand} ${vehicle.model}`,
      detail: `${vehicle.year} · ${vehicle.category}`,
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "fr"));

  return {
    ok: true,
    truncated: (bookings.count ?? bookings.data.length) > bookings.data.length,
    vehicles,
    bookings: bookings.data.map((row) => ({
      id: row.id,
      vehicleId: row.vehicle_id,
      customer: names.get(row.customer_id) ?? "Client inconnu",
      reference: row.id.slice(0, 8).toUpperCase(),
      startDate: row.start_date,
      endDate: row.end_date,
      status: row.status,
    })),
  };
}

export type RentalVehicleOption = {
  id: string;
  label: string;
};

export async function listRentalVehicleOptions(): Promise<
  { ok: true; vehicles: RentalVehicleOption[] } | { ok: false; message: string }
> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select("id, brand, model, year, offer_type, availability")
    .in("offer_type", ["rental", "both"])
    .order("brand", { ascending: true })
    .limit(300);

  if (error || !data) {
    return { ok: false, message: READ_ERROR };
  }

  return {
    ok: true,
    vehicles: data
      .filter((vehicle) => vehicle.availability !== "sold" && vehicle.availability !== "unavailable")
      .map((vehicle) => ({
        id: vehicle.id,
        label: `${vehicle.brand} ${vehicle.model} · ${vehicle.year}`,
      })),
  };
}

async function relatedNames(supabase: StaffClient, vehicleIds: string[], customerIds: string[]) {
  const [vehicles, customers] = await Promise.all([
    vehicleNameMap(supabase, vehicleIds),
    customerNameMap(supabase, customerIds),
  ]);

  if (!vehicles || !customers) {
    return null;
  }

  return { vehicles, customers };
}

function inclusiveDays(start: string, end: string) {
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return null;
  }

  return Math.round((endMs - startMs) / 86_400_000) + 1;
}

type LedgerPayment = {
  id: string;
  amount: number;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  rental_request_id: string | null;
  sale_inquiry_id: string | null;
};

function groupPayments(payments: LedgerPayment[], key: "rental_request_id" | "sale_inquiry_id") {
  const groups = new Map<string, LedgerPayment[]>();

  for (const payment of payments) {
    const id = payment[key];

    if (!id) {
      continue;
    }

    const current = groups.get(id) ?? [];
    current.push(payment);
    groups.set(id, current);
  }

  return groups;
}

function paymentMoment(payment: LedgerPayment) {
  const value = Date.parse(payment.paid_at ?? payment.created_at);
  return Number.isNaN(value) ? 0 : value;
}

function buildLedger(payments: LedgerPayment[], expected: number | null) {
  const sorted = [...payments].sort(
    (left, right) => paymentMoment(left) - paymentMoment(right) || left.created_at.localeCompare(right.created_at),
  );
  let running = 0;

  return sorted.map((payment) => {
    const counted = payment.status === "paid";

    if (counted) {
      running += payment.amount;
    }

    return {
      id: payment.id,
      amount: payment.amount,
      status: payment.status,
      paidAt: payment.paid_at,
      createdAt: payment.created_at,
      counted,
      cumulative: counted ? running : null,
      remaining: counted && expected != null ? Math.max(expected - running, 0) : null,
    };
  });
}

function followUpRow(input: {
  id: string;
  kind: "rental" | "sale";
  customer: string;
  vehicle: string;
  status: RentalStatus | SaleStatus;
  startDate: string | null;
  endDate: string | null;
  dailyPrice: number | null;
  days: number | null;
  expected: number | null;
  payments: LedgerPayment[];
}): PaymentFollowUp {
  const installments = buildLedger(input.payments, input.expected);
  const received = installments.reduce((sum, row) => (row.counted ? sum + row.amount : sum), 0);

  return {
    id: input.id,
    kind: input.kind,
    customer: input.customer,
    vehicle: input.vehicle,
    status: input.status,
    startDate: input.startDate,
    endDate: input.endDate,
    dailyPrice: input.dailyPrice,
    days: input.days,
    expected: input.expected,
    received,
    balance: paymentBalance(input.expected, received),
    installments,
  };
}

export type InvoiceDossier = PaymentFollowUp & {
  email: string;
  phone: string;
  vehicleYear: number;
};

export async function getInvoiceDossier(
  kind: "rental" | "sale",
  id: string,
): Promise<{ ok: true; dossier: InvoiceDossier } | { ok: false; status: "missing" | "unavailable" }> {
  if (!isUuid(id)) {
    return { ok: false, status: "missing" };
  }

  const supabase = await createSupabaseServerClient();

  if (kind === "rental") {
    const rental = await supabase
      .from("rental_requests")
      .select("id, vehicle_id, customer_id, start_date, end_date, status")
      .eq("id", id)
      .maybeSingle();

    if (rental.error) {
      return { ok: false, status: "unavailable" };
    }

    if (!rental.data) {
      return { ok: false, status: "missing" };
    }

    const loaded = await loadInvoiceParties(supabase, rental.data.customer_id, rental.data.vehicle_id);

    if (!loaded.ok) {
      return loaded;
    }

    const payments = await supabase
      .from("payments")
      .select("id, amount, status, paid_at, created_at, rental_request_id, sale_inquiry_id")
      .eq("rental_request_id", id)
      .order("created_at", { ascending: true });

    if (payments.error || !payments.data) {
      return { ok: false, status: "unavailable" };
    }

    const days = inclusiveDays(rental.data.start_date, rental.data.end_date);
    const daily = loaded.vehicle.rental_price_per_day;
    const row = followUpRow({
      id: rental.data.id,
      kind: "rental",
      customer: loaded.customer.full_name,
      vehicle: `${loaded.vehicle.brand} ${loaded.vehicle.model}`,
      status: rental.data.status,
      startDate: rental.data.start_date,
      endDate: rental.data.end_date,
      dailyPrice: daily,
      days,
      expected: daily == null || days == null ? null : daily * days,
      payments: payments.data,
    });

    return {
      ok: true,
      dossier: { ...row, email: loaded.customer.email, phone: loaded.customer.phone, vehicleYear: loaded.vehicle.year },
    };
  }

  const sale = await supabase
    .from("sale_inquiries")
    .select("id, vehicle_id, customer_id, status")
    .eq("id", id)
    .maybeSingle();

  if (sale.error) {
    return { ok: false, status: "unavailable" };
  }

  if (!sale.data) {
    return { ok: false, status: "missing" };
  }

  const loaded = await loadInvoiceParties(supabase, sale.data.customer_id, sale.data.vehicle_id);

  if (!loaded.ok) {
    return loaded;
  }

  const payments = await supabase
    .from("payments")
    .select("id, amount, status, paid_at, created_at, rental_request_id, sale_inquiry_id")
    .eq("sale_inquiry_id", id)
    .order("created_at", { ascending: true });

  if (payments.error || !payments.data) {
    return { ok: false, status: "unavailable" };
  }

  const row = followUpRow({
    id: sale.data.id,
    kind: "sale",
    customer: loaded.customer.full_name,
    vehicle: `${loaded.vehicle.brand} ${loaded.vehicle.model}`,
    status: sale.data.status,
    startDate: null,
    endDate: null,
    dailyPrice: null,
    days: null,
    expected: loaded.vehicle.sale_price,
    payments: payments.data,
  });

  return {
    ok: true,
    dossier: { ...row, email: loaded.customer.email, phone: loaded.customer.phone, vehicleYear: loaded.vehicle.year },
  };
}

async function loadInvoiceParties(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  customerId: string,
  vehicleId: string,
) {
  const [customer, vehicle] = await Promise.all([
    supabase.from("customers").select("full_name, email, phone").eq("id", customerId).maybeSingle(),
    supabase
      .from("vehicles")
      .select("brand, model, year, rental_price_per_day, sale_price")
      .eq("id", vehicleId)
      .maybeSingle(),
  ]);

  if (customer.error || vehicle.error) {
    return { ok: false as const, status: "unavailable" as const };
  }

  if (!customer.data || !vehicle.data) {
    return { ok: false as const, status: "missing" as const };
  }

  return { ok: true as const, customer: customer.data, vehicle: vehicle.data };
}

function paymentBalance(expected: number | null, received: number): PaymentBalance {
  if (expected == null) {
    return "unknown";
  }

  if (received >= expected) {
    return "settled";
  }

  if (received <= 0) {
    return "unpaid";
  }

  return "partial";
}

function balanceOrder(balance: PaymentBalance) {
  if (balance === "unpaid") {
    return 0;
  }

  if (balance === "partial") {
    return 1;
  }

  if (balance === "unknown") {
    return 2;
  }

  return 3;
}

async function paymentParties(
  supabase: StaffClient,
  payments: { rental_request_id: string | null; sale_inquiry_id: string | null }[],
) {
  const rentalIds = payments.flatMap((row) => (row.rental_request_id ? [row.rental_request_id] : []));
  const saleIds = payments.flatMap((row) => (row.sale_inquiry_id ? [row.sale_inquiry_id] : []));
  const [rentals, sales] = await Promise.all([
    rentalIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase.from("rental_requests").select("id, vehicle_id, customer_id").in("id", rentalIds),
    saleIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase.from("sale_inquiries").select("id, vehicle_id, customer_id").in("id", saleIds),
  ]);

  if (rentals.error || sales.error) {
    return null;
  }

  const links = [...(rentals.data ?? []), ...(sales.data ?? [])];
  const names = await relatedNames(
    supabase,
    links.map((row) => row.vehicle_id),
    links.map((row) => row.customer_id),
  );

  if (!names) {
    return null;
  }

  const parties = new Map<string, string>();

  for (const row of links) {
    const customer = names.customers.get(row.customer_id) ?? "Client inconnu";
    const vehicle = names.vehicles.get(row.vehicle_id) ?? "Véhicule inconnu";
    parties.set(row.id, `${customer} — ${vehicle}`);
  }

  return parties;
}

async function vehiclePriceMap(supabase: StaffClient, ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, { rental_price_per_day: number | null; sale_price: number | null }>();

  if (unique.length === 0) {
    return map;
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("id, rental_price_per_day, sale_price")
    .in("id", unique);

  if (error || !data) {
    return null;
  }

  for (const row of data) {
    map.set(row.id, row);
  }

  return map;
}

async function vehicleNameMap(supabase: StaffClient, ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, string>();

  if (unique.length === 0) {
    return map;
  }

  const { data, error } = await supabase.from("vehicles").select("id, brand, model").in("id", unique);

  if (error || !data) {
    return null;
  }

  for (const row of data) {
    map.set(row.id, `${row.brand} ${row.model}`);
  }

  return map;
}

async function customerNameMap(supabase: StaffClient, ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, string>();

  if (unique.length === 0) {
    return map;
  }

  const { data, error } = await supabase.from("customers").select("id, full_name").in("id", unique);

  if (error || !data) {
    return null;
  }

  for (const row of data) {
    map.set(row.id, row.full_name);
  }

  return map;
}
