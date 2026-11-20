"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { roleFormSchema } from "@/lib/validators/admin";

export async function setUserRole(formData: FormData) {
  const parsed = roleFormSchema.safeParse({
    id: formData.get("id"),
    role: formData.get("role"),
  });
  const access = await requireStaff();

  if (!access.ok || !parsed.success) {
    redirect("/admin/utilisateurs?notice=failed");
  }

  if (access.auth.role !== "admin") {
    redirect("/admin/utilisateurs?notice=forbidden");
  }

  if (access.auth.userId === parsed.data.id) {
    redirect("/admin/utilisateurs?notice=forbidden");
  }

  const { error } = await access.supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.id);

  if (error) {
    redirect("/admin/utilisateurs?notice=failed");
  }

  revalidateAdmin("/admin/utilisateurs");
  redirect("/admin/utilisateurs?notice=saved");
}
