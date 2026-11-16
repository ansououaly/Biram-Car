"use server";

import { createSupabasePublicClient } from "@/lib/supabase/public";
import { contactSchema } from "@/lib/validators/contact";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<
    Record<"fullName" | "email" | "phone" | "subject" | "message", string>
  >;
};

export async function sendContactMessage(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    subject: formData.get("subject"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    const fieldErrors: ContactFormState["fieldErrors"] = {};

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (
        typeof field === "string" &&
        field in { fullName: 1, email: 1, phone: 1, subject: 1, message: 1 } &&
        !fieldErrors[field as keyof NonNullable<ContactFormState["fieldErrors"]>]
      ) {
        fieldErrors[field as keyof NonNullable<ContactFormState["fieldErrors"]>] =
          issue.message;
      }
    }

    return {
      status: "error",
      message: "Vérifiez les champs indiqués.",
      fieldErrors,
    };
  }

  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return {
      status: "error",
      message:
        "L'envoi en ligne n'est pas encore activé. Renseignez la configuration Supabase, ou utilisez WhatsApp si le numéro est affiché.",
    };
  }

  const phone = parsed.data.phone?.trim() ? parsed.data.phone.trim() : null;
  const { error } = await supabase.rpc("submit_contact_message", {
    p_full_name: parsed.data.fullName,
    p_email: parsed.data.email,
    p_phone: phone,
    p_subject: parsed.data.subject,
    p_message: parsed.data.message,
  });

  if (error) {
    return {
      status: "error",
      message: "Le message n'a pas pu être enregistré. Réessayez plus tard.",
    };
  }

  return {
    status: "success",
    message: "Message envoyé. L'équipe vous répondra.",
  };
}
