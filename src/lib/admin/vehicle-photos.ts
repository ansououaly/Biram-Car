import type { createSupabaseServerClient } from "@/lib/supabase/server";
import { VEHICLE_IMAGE_BUCKET } from "@/lib/vehicles/queries";

type Db = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILES = 6;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 30 * 1024 * 1024;

export type PhotoStoreResult = "ok" | "partial" | "storage" | "failed";

export function imageFiles(formData: FormData) {
  const files: File[] = [];

  for (const value of formData.getAll("photos")) {
    if (typeof value === "string" || value.size <= 0) {
      continue;
    }

    const named = value as Blob & { name?: string };
    const name = typeof named.name === "string" ? named.name : "";

    if (!name) {
      continue;
    }

    files.push(named instanceof File ? named : new File([named], name, { type: named.type }));
  }

  return files;
}

function imageType(file: File) {
  if (IMAGE_TYPES.has(file.type)) {
    return file.type;
  }

  const name = file.name.toLowerCase();

  if (name.endsWith(".png")) {
    return "image/png";
  }

  if (name.endsWith(".webp")) {
    return "image/webp";
  }

  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) {
    return "image/jpeg";
  }

  return "";
}

export function imageProblem(files: File[]) {
  if (files.length > MAX_FILES) {
    return "Ajoutez 6 photos au maximum.";
  }

  const total = files.reduce((sum, file) => sum + file.size, 0);

  if (total > MAX_TOTAL_BYTES) {
    return "Le total des photos dépasse 30 Mo.";
  }

  if (files.some((file) => file.size > MAX_FILE_BYTES || !imageType(file))) {
    return "Chaque photo doit être un JPEG, PNG ou WebP de 10 Mo au plus.";
  }

  return null;
}

export function selectedCover(formData: FormData, count: number) {
  const raw = formData.get("coverIndex");

  if (typeof raw !== "string" || raw.trim() === "") {
    return null;
  }

  const index = Number(raw);

  if (!Number.isInteger(index) || index < 0 || index >= count) {
    return 0;
  }

  return index;
}

export async function storeVehiclePhotos(
  supabase: Db,
  vehicleId: string,
  files: File[],
  coverChoice: number | null,
): Promise<PhotoStoreResult> {
  const existing = await supabase
    .from("vehicle_images")
    .select("sort_order, is_cover")
    .eq("vehicle_id", vehicleId);

  if (existing.error) {
    return "failed";
  }

  const start =
    existing.data.reduce((max, image) => Math.max(max, image.sort_order), -1) + 1;
  const hasCover = existing.data.some((image) => image.is_cover);
  const insertedIds: Array<string | null> = [];
  let sawMissingBucket = false;

  for (const [index, file] of files.entries()) {
    const type = imageType(file);
    const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    const path = `${vehicleId}/${crypto.randomUUID()}.${extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await supabase.storage.from(VEHICLE_IMAGE_BUCKET).upload(path, bytes, {
      contentType: type,
      upsert: false,
    });

    if (uploaded.error) {
      if (/bucket/i.test(uploaded.error.message)) {
        sawMissingBucket = true;
      }

      insertedIds.push(null);
      continue;
    }

    const inserted = await supabase
      .from("vehicle_images")
      .insert({
        vehicle_id: vehicleId,
        storage_path: path,
        is_cover: false,
        sort_order: start + index,
      })
      .select("id")
      .single();

    if (inserted.error || !inserted.data) {
      await supabase.storage.from(VEHICLE_IMAGE_BUCKET).remove([path]);
      insertedIds.push(null);
      continue;
    }

    insertedIds.push(inserted.data.id);
  }

  const storedIds = insertedIds.filter((id): id is string => id !== null);

  if (storedIds.length === 0) {
    return sawMissingBucket ? "storage" : "failed";
  }

  const coverId =
    coverChoice !== null && insertedIds[coverChoice]
      ? insertedIds[coverChoice]
      : hasCover
        ? null
        : storedIds[0];

  if (coverId) {
    const cleared = await supabase
      .from("vehicle_images")
      .update({ is_cover: false })
      .eq("vehicle_id", vehicleId);

    if (!cleared.error) {
      await supabase.from("vehicle_images").update({ is_cover: true }).eq("id", coverId);
    }
  }

  return storedIds.length === files.length ? "ok" : "partial";
}

export async function removeVehicleFiles(supabase: Db, paths: string[]) {
  if (paths.length === 0) {
    return;
  }

  await supabase.storage.from(VEHICLE_IMAGE_BUCKET).remove(paths);
}
