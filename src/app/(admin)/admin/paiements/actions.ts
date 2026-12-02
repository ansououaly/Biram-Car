"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { invalidForm, paymentFormSchema, paymentUpdateSchema, type AdminFormState } from "@/lib/validators/admin";

export async function createPayment(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const parsed = paymentFormSchema.safeParse({
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    status: formData.get("status"),
    paidAt: formData.get("paidAt") ?? "",
    rentalRequestId: formData.get("rentalRequestId") ?? "",
    saleInquiryId: formData.get("saleInquiryId") ?? "",
  });

  if (!parsed.success) {
    return invalidForm(parsed.error);
  }

  const access = await requireStaff("payments");

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const payment = parsed.data;
  const rentalId = payment.rentalRequestId || null;
  const saleId = payment.saleInquiryId || null;

  if (rentalId) {
    const rental = await access.supabase.from("rental_requests").select("id").eq("id", rentalId).maybeSingle();

    if (rental.error || !rental.data) {
      return { status: "error", message: "La location liée est introuvable." };
    }
  }

  if (saleId) {
    const sale = await access.supabase.from("sale_inquiries").select("id").eq("id", saleId).maybeSingle();

    if (sale.error || !sale.data) {
      return { status: "error", message: "La vente liée est introuvable." };
    }
  }

  const paidAt = payment.paidAt || (payment.status === "paid" ? new Date().toISOString() : null);
  const { error } = await access.supabase.from("payments").insert({
    kind: payment.kind,
    amount: Number(payment.amount),
    status: payment.status,
    paid_at: paidAt || null,
    rental_request_id: rentalId,
    sale_inquiry_id: saleId,
  });

  if (error) {
    return { status: "error", message: "Le paiement n'a pas pu être enregistré." };
  }

  revalidateAdmin("/admin/paiements");
  redirect("/admin/paiements?notice=created");
}

export async function updatePayment(formData: FormData) {
  const parsed = paymentUpdateSchema.safeParse({
    id: formData.get("id"),
    amount: formData.get("amount"),
    status: formData.get("status"),
    paidAt: formData.get("paidAt") ?? "",
  });

  if (!parsed.success) {
    redirect("/admin/paiements?notice=failed");
  }

  const access = await requireStaff("payments");

  if (!access.ok) {
    redirect("/admin/paiements?notice=forbidden");
  }

  const payment = parsed.data;
  const paidAt = payment.paidAt || (payment.status === "paid" ? new Date().toISOString() : null);
  const { error } = await access.supabase
    .from("payments")
    .update({
      amount: Number(payment.amount),
      status: payment.status,
      paid_at: paidAt || null,
    })
    .eq("id", payment.id);

  revalidateAdmin("/admin/paiements");
  redirect(`/admin/paiements?notice=${error ? "failed" : "saved"}`);
}
