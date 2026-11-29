import { connection } from "next/server";

import { createSupabasePublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  Transmission,
  Vehicle,
  VehicleAvailability,
} from "@/types/domain";

export const VEHICLE_IMAGE_BUCKET = "vehicle-images";

/** Durée d’une URL signée. Elle est recalculée à chaque requête et ne doit pas être mise en cache. */
const SIGNED_URL_SECONDS = 60 * 60;

export type PublicVehicle = Pick<
  Vehicle,
  | "id"
  | "brand"
  | "model"
  | "year"
  | "category"
  | "transmission"
  | "fuel"
  | "seats"
  | "mileage"
  | "rental_price_per_day"
  | "sale_price"
  | "availability"
  | "offer_type"
> & {
  cover_url: string | null;
};

export type PublicVehicleImage = {
  id: string;
  url: string;
  is_cover: boolean;
};

export type PublicVehicleDetail = Vehicle & {
  images: PublicVehicleImage[];
};

export type VehicleListResult = {
  status: "unconfigured" | "unavailable" | "ready";
  vehicles: PublicVehicle[];
};

export type VehicleDetailResult =
  | { status: "unconfigured" }
  | { status: "unavailable" }
  | { status: "missing" }
  | { status: "ready"; vehicle: PublicVehicleDetail };

export type VehicleQuery = {
  offer?: "rental" | "sale";
  query?: string;
  brand?: string;
  category?: string;
  transmission?: Transmission;
  availability?: VehicleAvailability;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
};

export type FilterOptions = {
  brands: string[];
  categories: string[];
};

const COLUMNS =
  "id, brand, model, year, category, transmission, fuel, seats, mileage, rental_price_per_day, sale_price, availability, offer_type" as const;

export async function listPublicVehicles(
  filters: VehicleQuery = {},
): Promise<VehicleListResult> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return { status: "unconfigured", vehicles: [] };
  }

  let request = supabase
    .from("vehicles")
    .select(COLUMNS)
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (filters.offer === "rental") {
    request = request.in("offer_type", ["rental", "both"]);
  } else if (filters.offer === "sale") {
    request = request.in("offer_type", ["sale", "both"]);
  }

  const query = sanitizeQuery(filters.query ?? "");

  if (query) {
    request = request.or(`brand.ilike.%${query}%,model.ilike.%${query}%`);
  }

  if (filters.brand) {
    request = request.eq("brand", filters.brand);
  }

  if (filters.category) {
    request = request.eq("category", filters.category);
  }

  if (filters.transmission) {
    request = request.eq("transmission", filters.transmission);
  }

  if (filters.availability) {
    request = request.eq("availability", filters.availability);
  }

  if (filters.offer === "rental") {
    request = applyPrice(request, "rental_price_per_day", filters);
  } else if (filters.offer === "sale") {
    request = applyPrice(request, "sale_price", filters);
  }

  if (filters.limit) {
    request = request.limit(filters.limit);
  }

  const { data, error } = await request;

  if (error || !data) {
    return { status: "unavailable", vehicles: [] };
  }

  let vehicles: PublicVehicle[] = data.map((vehicle) => ({
    ...vehicle,
    cover_url: null,
  }));

  if (!filters.offer && (filters.minPrice != null || filters.maxPrice != null)) {
    vehicles = vehicles.filter((vehicle) => matchesEitherPrice(vehicle, filters));
  }

  vehicles = await attachCoverUrls(supabase, vehicles);

  return { status: "ready", vehicles };
}

export async function listFilterOptions(
  offer?: VehicleQuery["offer"],
): Promise<FilterOptions> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return { brands: [], categories: [] };
  }

  let request = supabase.from("vehicles").select("brand, category").eq("published", true);

  if (offer === "rental") {
    request = request.in("offer_type", ["rental", "both"]);
  } else if (offer === "sale") {
    request = request.in("offer_type", ["sale", "both"]);
  }

  const { data, error } = await request;

  if (error || !data) {
    return { brands: [], categories: [] };
  }

  return {
    brands: uniqueSorted(data.map((row) => row.brand)),
    categories: uniqueSorted(data.map((row) => row.category)),
  };
}

export async function getPublicVehicle(id: string): Promise<VehicleDetailResult> {
  if (!isUuid(id)) {
    return isSupabaseConfigured() ? { status: "missing" } : { status: "unconfigured" };
  }

  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return { status: "unconfigured" };
  }

  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();

  if (error) {
    return { status: "unavailable" };
  }

  if (!data) {
    return { status: "missing" };
  }

  const { data: images } = await supabase
    .from("vehicle_images")
    .select("id, storage_path, is_cover, sort_order")
    .eq("vehicle_id", id)
    .order("sort_order", { ascending: true });

  const sorted = [...(images ?? [])].sort((left, right) => {
    if (left.is_cover !== right.is_cover) {
      return left.is_cover ? -1 : 1;
    }

    return left.sort_order - right.sort_order;
  });

  const signed = await signVehicleImagePaths(
    supabase,
    sorted.map((image) => image.storage_path),
  );

  return {
    status: "ready",
    vehicle: {
      ...data,
      images: sorted.flatMap((image) => {
        const url = signed.get(image.storage_path);

        if (!url) {
          return [];
        }

        return [{ id: image.id, url, is_cover: image.is_cover }];
      }),
    },
  };
}

function applyPrice<Query extends { gte: (column: string, value: number) => Query; lte: (column: string, value: number) => Query }>(
  request: Query,
  column: "rental_price_per_day" | "sale_price",
  filters: VehicleQuery,
) {
  let next = request;

  if (filters.minPrice != null) {
    next = next.gte(column, filters.minPrice);
  }

  if (filters.maxPrice != null) {
    next = next.lte(column, filters.maxPrice);
  }

  return next;
}

function matchesEitherPrice(vehicle: PublicVehicle, filters: VehicleQuery) {
  const prices = [
    vehicle.offer_type === "sale" ? null : vehicle.rental_price_per_day,
    vehicle.offer_type === "rental" ? null : vehicle.sale_price,
  ].filter((price): price is number => price != null);

  return prices.some(
    (price) =>
      (filters.minPrice == null || price >= filters.minPrice) &&
      (filters.maxPrice == null || price <= filters.maxPrice),
  );
}

async function attachCoverUrls(
  supabase: NonNullable<ReturnType<typeof createSupabasePublicClient>>,
  vehicles: PublicVehicle[],
) {
  if (vehicles.length === 0) {
    return vehicles;
  }

  const { data } = await supabase
    .from("vehicle_images")
    .select("vehicle_id, storage_path, is_cover, sort_order")
    .in(
      "vehicle_id",
      vehicles.map((vehicle) => vehicle.id),
    );

  const covers = new Map<string, { storage_path: string; is_cover: boolean; sort_order: number }>();

  for (const image of data ?? []) {
    const current = covers.get(image.vehicle_id);

    if (
      !current ||
      (image.is_cover && !current.is_cover) ||
      (image.is_cover === current.is_cover && image.sort_order < current.sort_order)
    ) {
      covers.set(image.vehicle_id, image);
    }
  }

  const signed = await signVehicleImagePaths(
    supabase,
    [...covers.values()].map((image) => image.storage_path),
  );

  return vehicles.map((vehicle) => {
    const cover = covers.get(vehicle.id);

    return {
      ...vehicle,
      cover_url: cover ? (signed.get(cover.storage_path) ?? null) : null,
    };
  });
}

type ImageSigner = {
  storage: {
    from(bucket: string): {
      createSignedUrl(
        path: string,
        expiresIn: number,
      ): Promise<{
        data: { signedUrl: string } | null;
        error: { message: string } | null;
      }>;
      createSignedUrls(
        paths: string[],
        expiresIn: number,
      ): Promise<{
        data: Array<{
          error: string | null;
          path: string | null;
          signedUrl: string | null;
        }> | null;
        error: { message: string } | null;
      }>;
    };
  };
};

export async function signVehicleImagePaths(supabase: ImageSigner, paths: string[]) {
  await connection();

  const signed = new Map<string, string>();
  const stored = new Set<string>();

  for (const path of paths) {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      signed.set(path, path);
    } else if (path) {
      stored.add(path);
    }
  }

  const unique = [...stored];

  if (unique.length === 0) {
    return signed;
  }

  const bucket = supabase.storage.from(VEHICLE_IMAGE_BUCKET);

  if (unique.length === 1) {
    const path = unique[0];
    const { data, error } = await bucket.createSignedUrl(path, SIGNED_URL_SECONDS);

    if (!error && data?.signedUrl) {
      signed.set(path, data.signedUrl);
    }

    return signed;
  }

  const { data, error } = await bucket.createSignedUrls(unique, SIGNED_URL_SECONDS);

  if (error || !data) {
    return signed;
  }

  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) {
      signed.set(item.path, item.signedUrl);
    }
  }

  return signed;
}

function uniqueSorted(values: string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((left, right) =>
    left.localeCompare(right, "fr"),
  );
}

function sanitizeQuery(value: string) {
  return value.replace(/[%_,()*\\]/g, " ").trim().slice(0, 60);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
