"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { invalidForm, settingsFormSchema, type AdminFormState } from "@/lib/validators/admin";

export async function updateSettings(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = settingsFormSchema.safeParse({
    id: formData.get("id"),
    companyName: formData.get("companyName"),
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
    address: formData.get("address") ?? "",
    about: formData.get("about") ?? "",
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("settings");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const settings = parsed.data;
  const { error } = await access.supabase
    .from("app_settings")
    .update({
      company_name: settings.companyName,
      phone: settings.phone || null,
      email: settings.email || null,
      whatsapp: settings.whatsapp || null,
      address: settings.address || null,
      about: settings.about || null,
    })
    .eq("id", settings.id);

  if (error) {
    return { status: "error", message: "La fiche n'a pas pu être enregistrée." };
  }

  revalidateAdmin("/admin/parametres");
  revalidatePath("/");
  revalidatePath("/contact");
  redirect("/admin/parametres?notice=saved");
}
