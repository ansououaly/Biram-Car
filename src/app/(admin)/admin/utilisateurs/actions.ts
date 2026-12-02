"use server";

import { redirect } from "next/navigation";

import { FUNCTION_ACCESS, type StaffFunction } from "@/lib/auth/access";
import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ACCESS_MODULES, type AccessLevel, type StaffAccess } from "@/types/domain";
import { createStaffSchema, invalidForm, userAccessSchema, type AdminFormState } from "@/lib/validators/admin";

function chosenAccess(fonction: StaffFunction, values: Partial<Record<(typeof ACCESS_MODULES)[number], AccessLevel | "" | undefined>>) {
  if (fonction === "responsable") {
    return FUNCTION_ACCESS.responsable.access;
  }

  const access: StaffAccess = { ...FUNCTION_ACCESS[fonction].access };

  for (const module of ACCESS_MODULES) {
    const level = values[module];

    if (level === "none" || level === "view" || level === "edit") {
      access[module] = level;
    }
  }

  return access;
}

export async function createStaffUser(_previous: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = createStaffSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    fonction: formData.get("fonction"),
    ...Object.fromEntries(ACCESS_MODULES.map((module) => [module, formData.get(module) ?? ""])),
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff();

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  if (access.auth.role !== "admin") {
    return { status: "error", message: "Action non autorisée." };
  }

  const admin = createSupabaseAdminClient();

  if (!admin) {
    return {
      status: "error",
      message: "La clé secrète du serveur est absente. Ajoutez SUPABASE_SERVICE_ROLE_KEY dans .env.local, puis redémarrez.",
    };
  }

  const account = parsed.data;
  const duties = {
    role: FUNCTION_ACCESS[account.fonction].role,
    access: chosenAccess(account.fonction, account),
  };
  const created = await admin.auth.admin.createUser({
    email: account.email,
    password: account.password,
    email_confirm: true,
    user_metadata: { full_name: account.fullName },
  });

  if (created.error || !created.data.user) {
    const duplicate = /already|registered|exists/i.test(created.error?.message ?? "");
    return {
      status: "error",
      message: duplicate ? "Un compte existe déjà avec cet e-mail." : "Le compte n'a pas pu être créé.",
    };
  }

  const { error } = await access.supabase
    .from("profiles")
    .update({
      full_name: account.fullName,
      phone: account.phone || null,
      role: duties.role,
      access: duties.access,
    })
    .eq("id", created.data.user.id);

  if (error) {
    return {
      status: "error",
      message: "Le compte est créé, mais les droits n'ont pas été enregistrés. Appliquez le script des droits dans Supabase.",
    };
  }

  revalidateAdmin("/admin/utilisateurs");
  redirect("/admin/utilisateurs?notice=account");
}

export async function saveUserAccess(formData: FormData) {
  const parsed = userAccessSchema.safeParse({
    id: formData.get("id"),
    fonction: formData.get("fonction"),
    ...Object.fromEntries(ACCESS_MODULES.map((module) => [module, formData.get(module) ?? ""])),
  });
  const access = await requireStaff();

  if (!access.ok || !parsed.success || access.auth.role !== "admin" || access.auth.userId === parsed.data?.id) {
    redirect("/admin/utilisateurs?notice=forbidden");
  }

  const duties = {
    role: FUNCTION_ACCESS[parsed.data.fonction].role,
    access: chosenAccess(parsed.data.fonction, parsed.data),
  };

  if (duties.role !== "admin") {
    const [{ count }, current] = await Promise.all([
      access.supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin"),
      access.supabase.from("profiles").select("role").eq("id", parsed.data.id).maybeSingle(),
    ]);

    if (current.data?.role === "admin" && (count ?? 0) <= 1) {
      redirect("/admin/utilisateurs?notice=forbidden");
    }
  }

  const { error } = await access.supabase
    .from("profiles")
    .update({ role: duties.role, access: duties.access })
    .eq("id", parsed.data.id);

  if (error) {
    redirect("/admin/utilisateurs?notice=failed");
  }

  revalidateAdmin("/admin/utilisateurs");
  redirect("/admin/utilisateurs?notice=saved");
}
