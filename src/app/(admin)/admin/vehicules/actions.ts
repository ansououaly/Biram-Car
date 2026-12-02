"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateVehicles } from "@/lib/admin/revalidate";
import {
  imageFiles,
  imageProblem,
  removeVehicleFiles,
  selectedCover,
  storeVehiclePhotos,
  type PhotoStoreResult,
} from "@/lib/admin/vehicle-photos";
import { invalidForm, vehicleFormSchema, type AdminFormState } from "@/lib/validators/admin";

export async function createVehicle(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = vehicleFormSchema.safeParse(vehicleInput(formData));

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const files = imageFiles(formData);
  const problem = imageProblem(files);

  if (problem) {
    return { status: "error", message: problem };
  }

  const access = await requireStaff("vehicles");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const { data, error } = await access.supabase
    .from("vehicles")
    .insert(vehiclePayload(parsed.data))
    .select("id")
    .single();

  if (error || !data) {
    return { status: "error", message: "Le véhicule n'a pas pu être enregistré." };
  }

  const photoNotice = files.length === 0 ? null : await photoNoticeFor(access.supabase, data.id, files, formData);

  revalidateVehicles(data.id);
  redirect(vehiclePath(data.id, photoNotice === "storage" ? "storage" : photoNotice ? "photo" : "created"));
}

export async function updateVehicle(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const id = String(formData.get("id") ?? "");
  const parsed = vehicleFormSchema.safeParse(vehicleInput(formData));

  if (!isUuid(id)) {
    return { status: "error", message: "Véhicule invalide." };
  }

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("vehicles");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const { error } = await access.supabase.from("vehicles").update(vehiclePayload(parsed.data)).eq("id", id);

  if (error) {
    return { status: "error", message: "Le véhicule n'a pas pu être modifié." };
  }

  revalidateVehicles(id);
  redirect(vehiclePath(id, "saved"));
}

export async function deleteVehicle(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const access = await requireStaff("vehicles");

  if (!access.ok || !isUuid(id)) {
    redirect("/admin/vehicules?notice=forbidden");
  }

  const images = await access.supabase
    .from("vehicle_images")
    .select("storage_path")
    .eq("vehicle_id", id);

  const { error } = await access.supabase.from("vehicles").delete().eq("id", id);

  if (error) {
    redirect(`/admin/vehicules/${id}?notice=${error.code === "23503" ? "blocked" : "failed"}`);
  }

  await removeVehicleFiles(
    access.supabase,
    (images.data ?? []).map((image) => image.storage_path),
  );
  revalidateVehicles(id);
  redirect("/admin/vehicules?notice=deleted");
}

export async function addVehiclePhotos(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const id = String(formData.get("id") ?? "");
  const files = imageFiles(formData);

  if (!isUuid(id)) {
    return { status: "error", message: "Véhicule invalide." };
  }

  if (files.length === 0) {
    return { status: "error", message: "Choisissez au moins une photo." };
  }

  const problem = imageProblem(files);

  if (problem) {
    return { status: "error", message: problem };
  }

  const access = await requireStaff("vehicles");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const notice = await photoNoticeFor(access.supabase, id, files, formData);

  if (notice === "storage") {
    return {
      status: "error",
      message: "Le bucket vehicle-images est absent. Créez-le dans Supabase Storage avant d'envoyer des photos.",
    };
  }

  if (notice === "failed") {
    return { status: "error", message: "Les photos n'ont pas pu être enregistrées." };
  }

  revalidateVehicles(id);
  redirect(vehiclePath(id, notice ?? "photos"));
}

export async function setVehicleCover(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const imageId = String(formData.get("imageId") ?? "");
  const access = await requireStaff("vehicles");

  if (!access.ok || !isUuid(id) || !isUuid(imageId)) {
    redirect("/admin/vehicules?notice=forbidden");
  }

  const image = await access.supabase
    .from("vehicle_images")
    .select("id")
    .eq("id", imageId)
    .eq("vehicle_id", id)
    .maybeSingle();

  if (image.error || !image.data) {
    redirect(vehiclePath(id, "failed"));
  }

  const cleared = await access.supabase
    .from("vehicle_images")
    .update({ is_cover: false })
    .eq("vehicle_id", id);
  const selected = await access.supabase
    .from("vehicle_images")
    .update({ is_cover: true })
    .eq("id", imageId)
    .eq("vehicle_id", id);

  revalidateVehicles(id);
  redirect(vehiclePath(id, cleared.error || selected.error ? "failed" : "cover"));
}

export async function deleteVehiclePhoto(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const imageId = String(formData.get("imageId") ?? "");
  const access = await requireStaff("vehicles");

  if (!access.ok || !isUuid(id) || !isUuid(imageId)) {
    redirect("/admin/vehicules?notice=forbidden");
  }

  const current = await access.supabase
    .from("vehicle_images")
    .select("storage_path, is_cover")
    .eq("id", imageId)
    .eq("vehicle_id", id)
    .maybeSingle();

  if (current.error || !current.data) {
    redirect(vehiclePath(id, "failed"));
  }

  const removed = await access.supabase
    .from("vehicle_images")
    .delete()
    .eq("id", imageId)
    .eq("vehicle_id", id);

  if (removed.error) {
    redirect(vehiclePath(id, "failed"));
  }

  await removeVehicleFiles(access.supabase, [current.data.storage_path]);

  if (current.data.is_cover) {
    const next = await access.supabase
      .from("vehicle_images")
      .select("id")
      .eq("vehicle_id", id)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (next.data) {
      await access.supabase.from("vehicle_images").update({ is_cover: true }).eq("id", next.data.id);
    }
  }

  revalidateVehicles(id);
  redirect(vehiclePath(id, "photo-removed"));
}

export async function setVehiclePublished(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const published = formData.get("published") === "true";
  const access = await requireStaff("vehicles");

  if (!access.ok || !isUuid(id)) {
    redirect("/admin/vehicules?notice=forbidden");
  }

  const { error } = await access.supabase.from("vehicles").update({ published }).eq("id", id);

  if (error) {
    redirect("/admin/vehicules?notice=failed");
  }

  revalidateVehicles(id);
  redirect(published ? "/admin/vehicules?notice=published" : "/admin/vehicules?notice=unpublished");
}

function vehicleInput(formData: FormData) {
  return {
    brand: formData.get("brand"),
    model: formData.get("model"),
    year: formData.get("year"),
    category: formData.get("category"),
    transmission: formData.get("transmission"),
    fuel: formData.get("fuel"),
    seats: formData.get("seats"),
    mileage: formData.get("mileage"),
    description: formData.get("description") ?? "",
    offerType: formData.get("offerType"),
    availability: formData.get("availability"),
    rentalPrice: formData.get("rentalPrice") ?? "",
    salePrice: formData.get("salePrice") ?? "",
    published: formData.get("published") === "on",
  };
}

function vehiclePayload(vehicle: {
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: "manual" | "automatic";
  fuel: "petrol" | "diesel" | "hybrid" | "electric";
  seats: number;
  mileage: number;
  description: string;
  offerType: "rental" | "sale" | "both";
  availability: "available" | "rented" | "sold" | "maintenance" | "unavailable";
  rentalPrice: string;
  salePrice: string;
  published: boolean;
}) {
  return {
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    category: vehicle.category,
    transmission: vehicle.transmission,
    fuel: vehicle.fuel,
    seats: vehicle.seats,
    mileage: vehicle.mileage,
    description: vehicle.description,
    offer_type: vehicle.offerType,
    availability: vehicle.availability,
    rental_price_per_day: vehicle.offerType === "sale" ? null : Number(vehicle.rentalPrice),
    sale_price: vehicle.offerType === "rental" ? null : Number(vehicle.salePrice),
    published: vehicle.published,
  };
}

async function photoNoticeFor(
  supabase: Extract<Awaited<ReturnType<typeof requireStaff>>, { ok: true }>["supabase"],
  vehicleId: string,
  files: File[],
  formData: FormData,
) {
  const result: PhotoStoreResult = await storeVehiclePhotos(
    supabase,
    vehicleId,
    files,
    selectedCover(formData, files.length),
  );

  if (result === "ok") {
    return null;
  }

  if (result === "partial") {
    return "photo";
  }

  return result;
}

function vehiclePath(id: string, notice: string) {
  return `/admin/vehicules/${id}?notice=${notice}`;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
