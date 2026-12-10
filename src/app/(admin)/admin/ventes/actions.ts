"use server";

import { redirect } from "next/navigation";

import { updateVehicleAvailability } from "@/lib/admin/availability";
import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin, revalidateVehicles } from "@/lib/admin/revalidate";
import { SALE_STATUSES, type SaleStatus } from "@/types/domain";

const NEXT_STATUS: Record<SaleStatus, SaleStatus[]> = {
  new: ["contacted", "cancelled"],
  contacted: ["negotiation", "cancelled"],
  negotiation: ["sold", "cancelled"],
  sold: [],
  cancelled: [],
};

export async function setSaleStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const access = await requireStaff("sales");

  if (!access.ok || !isUuid(id) || !isSaleStatus(status)) {
    redirect("/admin/ventes?notice=forbidden");
  }

  const { data: current, error: readError } = await access.supabase
    .from("sale_inquiries")
    .select("id, vehicle_id, status")
    .eq("id", id)
    .maybeSingle();

  if (readError || !current || !NEXT_STATUS[current.status].includes(status)) {
    redirect("/admin/ventes?notice=failed");
  }

  const { error } = await access.supabase.from("sale_inquiries").update({ status }).eq("id", current.id);

  if (error) {
    redirect("/admin/ventes?notice=failed");
  }

  if (status === "sold") {
    const vehicleUpdate = await updateVehicleAvailability(access.supabase, current.vehicle_id, "sold");

    if (vehicleUpdate === "failed") {
      revalidateAdmin("/admin/ventes");
      revalidateVehicles();
      redirect("/admin/ventes?notice=partial");
    }

    revalidateVehicles();
  }

  revalidateAdmin("/admin/ventes");
  redirect("/admin/ventes?notice=saved");
}

function isSaleStatus(value: string): value is SaleStatus {
  return SALE_STATUSES.some((status) => status === value);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
