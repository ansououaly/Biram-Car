"use server";

import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/admin/guard";
import { revalidateAdmin } from "@/lib/admin/revalidate";
import { invalidForm, paymentFormSchema, type AdminFormState } from "@/lib/validators/admin";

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

  const access = await requireStaff();

  if (!access.ok) {
    return { status: "error", message: access.message };
  }

  const payment = parsed.data;
  const paidAt = payment.paidAt || (payment.status === "paid" ? new Date().toISOString() : null);
  const { error } = await access.supabase.from("payments").insert({
    kind: payment.kind,
    amount: Number(payment.amount),
    status: payment.status,
    paid_at: paidAt || null,
    rental_request_id: payment.rentalRequestId || null,
    sale_inquiry_id: payment.saleInquiryId || null,
  });

  if (error) {
    return { status: "error", message: "Le paiement n'a pas pu être enregistré." };
  }

  revalidateAdmin("/admin/paiements");
  redirect("/admin/paiements?notice=created");
}
