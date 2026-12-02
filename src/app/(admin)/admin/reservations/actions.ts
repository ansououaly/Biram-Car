"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminRentalFormSchema, invalidForm, type AdminFormState } from "@/lib/validators/admin";

type StaffClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export async function createAdminReservation(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = adminRentalFormSchema.safeParse({
    vehicleId: formData.get("vehicleId"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    message: formData.get("message") ?? "",
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("reservations");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const { data: vehicle, error: vehicleError } = await access.supabase
    .from("vehicles")
    .select("id, offer_type, availability")
    .eq("id", parsed.data.vehicleId)
    .maybeSingle();

  if (vehicleError || !vehicle) {
    return { status: "error", message: "Ce véhicule est introuvable." };
  }

  if (vehicle.offer_type === "sale") {
    return { status: "error", message: "Ce véhicule n'est pas proposé à la location." };
  }

  if (vehicle.availability === "sold" || vehicle.availability === "unavailable") {
    return { status: "error", message: "Ce véhicule n'est pas disponible à la location." };
  }

  const email = parsed.data.email.toLowerCase();
  const customerId = await findOrCreateCustomer(access.supabase, {
    fullName: parsed.data.fullName.trim(),
    email,
    phone: parsed.data.phone.trim(),
  });

  if (!customerId) {
    return { status: "error", message: "Le client n'a pas pu être enregistré." };
  }

  const { data: created, error } = await access.supabase
    .from("rental_requests")
    .insert({
      vehicle_id: vehicle.id,
      customer_id: customerId,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      status: "pending",
      message: parsed.data.message.trim() || null,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { status: "error", message: "La réservation n'a pas pu être enregistrée." };
  }

  revalidateAdmin("/admin/reservations");
  revalidateAdmin("/admin/clients");
  revalidateAdmin(`/admin/clients/${customerId}`);
  redirect(`/admin/reservations/${created.id}?notice=created`);
}

async function findOrCreateCustomer(
  supabase: StaffClient,
  customer: { fullName: string; email: string; phone: string },
) {
  const existing = await supabase.from("customers").select("id").eq("email", customer.email).maybeSingle();

  if (existing.error) {
    return null;
  }

  if (existing.data) {
    return existing.data.id;
  }

  const inserted = await supabase
    .from("customers")
    .insert({ full_name: customer.fullName, email: customer.email, phone: customer.phone })
    .select("id")
    .single();

  if (!inserted.error && inserted.data) {
    return inserted.data.id;
  }

  if (inserted.error?.code !== "23505") {
    return null;
  }

  const raced = await supabase.from("customers").select("id").eq("email", customer.email).maybeSingle();

  return raced.data?.id ?? null;
}
