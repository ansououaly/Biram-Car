"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { expenseFormSchema, invalidForm, type AdminFormState } from "@/lib/validators/admin";

export async function createExpense(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = expenseFormSchema.safeParse({
    category: formData.get("category"),
    amount: formData.get("amount"),
    label: formData.get("label"),
    spentAt: formData.get("spentAt"),
    vehicleId: formData.get("vehicleId") ?? "",
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("expenses");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const expense = parsed.data;
  const { error } = await access.supabase.from("expenses").insert({
    category: expense.category,
    amount: Number(expense.amount),
    label: expense.label,
    spent_at: expense.spentAt,
    vehicle_id: expense.vehicleId || null,
  });

  if (error) {
    return { status: "error", message: "La dépense n'a pas pu être enregistrée." };
  }

  revalidateAdmin("/admin/depenses");
  redirect("/admin/depenses?notice=created");
}
