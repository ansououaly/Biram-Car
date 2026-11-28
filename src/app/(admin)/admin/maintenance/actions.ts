"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { invalidForm, maintenanceFormSchema, type AdminFormState } from "@/lib/validators/admin";

export async function createMaintenance(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = maintenanceFormSchema.safeParse({
    vehicleId: formData.get("vehicleId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    cost: formData.get("cost") ?? "",
    performedAt: formData.get("performedAt"),
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff();

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const record = parsed.data;
  const { error } = await access.supabase.from("maintenance_records").insert({
    vehicle_id: record.vehicleId,
    title: record.title,
    description: record.description || null,
    cost: record.cost ? Number(record.cost) : null,
    performed_at: record.performedAt,
  });

  if (error) {
    return { status: "error", message: "L'intervention n'a pas pu être enregistrée." };
  }

  if (record.cost) {
    const expense = await access.supabase.from("expenses").insert({
      category: "maintenance",
      amount: Number(record.cost),
      label: record.title,
      spent_at: record.performedAt,
      vehicle_id: record.vehicleId,
    });

    if (expense.error) {
      revalidateAdmin("/admin/maintenance");
      redirect("/admin/maintenance?notice=maintenance-cost");
    }
  }

  revalidateAdmin("/admin/maintenance");
  revalidateAdmin("/admin/depenses");
  redirect("/admin/maintenance?notice=created");
}
