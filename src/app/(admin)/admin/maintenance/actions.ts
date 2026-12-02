"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { invalidForm, maintenanceFormSchema, maintenanceUpdateSchema, type AdminFormState } from "@/lib/validators/admin";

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

  const access = await requireStaff("maintenance");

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

export async function updateMaintenance(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = maintenanceUpdateSchema.safeParse({
    id: formData.get("id"),
    vehicleId: formData.get("vehicleId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    cost: formData.get("cost") ?? "",
    performedAt: formData.get("performedAt"),
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("maintenance");

  if (!access.ok) {
    return { status: "error", message: "Action non autorisée." };
  }

  const record = parsed.data;
  const current = await access.supabase
    .from("maintenance_records")
    .select("id, vehicle_id, title, cost, performed_at")
    .eq("id", record.id)
    .maybeSingle();

  if (current.error || !current.data) {
    return { status: "error", message: "L'intervention est introuvable." };
  }

  const { error } = await access.supabase
    .from("maintenance_records")
    .update({
      vehicle_id: record.vehicleId,
      title: record.title,
      description: record.description || null,
      cost: record.cost ? Number(record.cost) : null,
      performed_at: record.performedAt,
    })
    .eq("id", record.id);

  if (error) {
    return { status: "error", message: "L'intervention n'a pas pu être modifiée." };
  }

  const expenseError = await syncMaintenanceExpense(access.supabase, current.data, {
    vehicleId: record.vehicleId,
    title: record.title,
    cost: record.cost ? Number(record.cost) : null,
    performedAt: record.performedAt,
  });

  revalidateAdmin("/admin/maintenance");
  revalidateAdmin("/admin/depenses");
  redirect(expenseError ? "/admin/maintenance?notice=maintenance-cost" : "/admin/maintenance?notice=saved");
}

async function syncMaintenanceExpense(
  supabase: Extract<Awaited<ReturnType<typeof requireStaff>>, { ok: true }>["supabase"],
  previous: { vehicle_id: string; title: string; cost: number | null; performed_at: string },
  next: { vehicleId: string; title: string; cost: number | null; performedAt: string },
) {
  let expenseId: string | null = null;

  if (previous.cost != null) {
    const existing = await supabase
      .from("expenses")
      .select("id")
      .eq("category", "maintenance")
      .eq("vehicle_id", previous.vehicle_id)
      .eq("label", previous.title)
      .eq("amount", previous.cost)
      .eq("spent_at", previous.performed_at)
      .limit(1)
      .maybeSingle();

    if (existing.error) {
      return true;
    }

    expenseId = existing.data?.id ?? null;
  }

  if (expenseId && next.cost == null) {
    const removed = await supabase.from("expenses").delete().eq("id", expenseId);
    return Boolean(removed.error);
  }

  if (expenseId && next.cost != null) {
    const updated = await supabase
      .from("expenses")
      .update({
        amount: next.cost,
        label: next.title,
        spent_at: next.performedAt,
        vehicle_id: next.vehicleId,
      })
      .eq("id", expenseId);
    return Boolean(updated.error);
  }

  if (!expenseId && next.cost != null) {
    const inserted = await supabase.from("expenses").insert({
      category: "maintenance",
      amount: next.cost,
      label: next.title,
      spent_at: next.performedAt,
      vehicle_id: next.vehicleId,
    });
    return Boolean(inserted.error);
  }

  return false;
}
