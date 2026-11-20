import { revalidatePath } from "next/cache";

export function revalidateVehicles(vehicleId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/vehicules");
  revalidatePath("/");
  revalidatePath("/vehicules");
  revalidatePath("/location");
  revalidatePath("/vente");

  if (vehicleId) {
    revalidatePath(`/admin/vehicules/${vehicleId}`);
    revalidatePath(`/vehicules/${vehicleId}`);
  }
}

export function revalidateAdmin(path: string) {
  revalidatePath("/admin");
  revalidatePath(path);
}
