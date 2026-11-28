"use server";

import { createSupabasePublicClient } from "@/lib/supabase/public";
import { vehicleRequestSchema } from "@/lib/validators/vehicle-request";

export type VehicleRequestState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<
    Record<"fullName" | "email" | "phone" | "message" | "startDate" | "endDate" | "intent", string>
  >;
};

export async function sendVehicleRequest(
  _previous: VehicleRequestState,
  formData: FormData,
): Promise<VehicleRequestState> {
  const parsed = vehicleRequestSchema.safeParse({
    vehicleId: formData.get("vehicleId"),
    intent: formData.get("intent"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    message: formData.get("message") ?? "",
    startDate: formData.get("startDate") ?? "",
    endDate: formData.get("endDate") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: VehicleRequestState["fieldErrors"] = {};

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];

      if (typeof field === "string" && !fieldErrors[field as keyof typeof fieldErrors]) {
        fieldErrors[field as keyof typeof fieldErrors] = issue.message;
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
      message: "La demande en ligne n'est pas encore activée. Utilisez le formulaire de contact ou WhatsApp.",
    };
  }

  const { data, error } = await supabase.rpc("submit_vehicle_request", {
    p_vehicle_id: parsed.data.vehicleId,
    p_intent: parsed.data.intent,
    p_full_name: parsed.data.fullName,
    p_email: parsed.data.email,
    p_phone: parsed.data.phone,
    p_message: parsed.data.message ?? "",
    p_start_date: parsed.data.intent === "rental" ? (parsed.data.startDate ?? null) : null,
    p_end_date: parsed.data.intent === "rental" ? (parsed.data.endDate ?? null) : null,
  });

  if (error || !data) {
    return { status: "error", message: "La demande n'a pas pu être enregistrée." };
  }

  switch (data) {
    case "ok_rental":
      return {
        status: "success",
        message: "Demande envoyée. Elle reste en attente jusqu'à confirmation par l'équipe.",
      };
    case "ok_sale":
      return {
        status: "success",
        message: "Demande d'achat envoyée. L'équipe vous recontactera.",
      };
    case "not_for_rent":
      return { status: "error", message: "Ce véhicule n'est pas proposé à la location." };
    case "not_for_sale":
      return { status: "error", message: "Ce véhicule n'est pas proposé à la vente." };
    case "unavailable":
      return { status: "error", message: "Ce véhicule n'est pas disponible à la location." };
    case "sold":
      return { status: "error", message: "Ce véhicule est déjà vendu." };
    case "conflict":
      return {
        status: "error",
        message: "Ces dates chevauchent une location confirmée ou déjà en cours. Choisissez une autre période.",
      };
    case "missing_vehicle":
      return { status: "error", message: "Ce véhicule n'est plus disponible." };
    case "invalid":
      return { status: "error", message: "Vérifiez les informations de la demande." };
    default:
      return { status: "error", message: "La demande n'a pas pu être enregistrée." };
  }
}
