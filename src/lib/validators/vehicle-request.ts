import { z } from "zod";

import { RENTAL_CONTRACT_VERSION } from "@/lib/contracts/rental";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Indiquez une date valide.");

export const vehicleRequestSchema = z
  .object({
    vehicleId: z.uuid("Véhicule invalide."),
    intent: z.enum(["rental", "sale"], { error: "Choisissez une location ou un achat." }),
    fullName: z.string().trim().min(2, "Indiquez votre nom.").max(80, "Le nom est trop long."),
    email: z.email("Indiquez une adresse e-mail valide."),
    phone: z
      .string()
      .trim()
      .min(6, "Indiquez un téléphone.")
      .max(30, "Le téléphone est trop long."),
    message: z.string().trim().max(2000, "Le message est trop long.").optional().or(z.literal("")),
    startDate: z.string().optional().or(z.literal("")),
    endDate: z.string().optional().or(z.literal("")),
    contractAccepted: z.string().optional().or(z.literal("")),
    contractVersion: z.string().optional().or(z.literal("")),
  })
  .superRefine((value, context) => {
    if (value.intent !== "rental") {
      return;
    }

    if (value.contractAccepted !== "yes" || value.contractVersion !== RENTAL_CONTRACT_VERSION) {
      context.addIssue({
        code: "custom",
        path: ["contractAccepted"],
        message: "Acceptez le contrat de location avant d'envoyer la demande.",
      });
    }

    const start = isoDate.safeParse(value.startDate);
    const end = isoDate.safeParse(value.endDate);

    if (!start.success) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Indiquez une date de départ.",
      });
    }

    if (!end.success) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Indiquez une date de retour.",
      });
    }

    if (start.success && end.success && end.data < start.data) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Le retour doit être le jour du départ ou après.",
      });
    }

    if (start.success && start.data < todayIso()) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "La date de départ ne peut pas être passée.",
      });
    }
  });

export type VehicleRequestInput = z.infer<typeof vehicleRequestSchema>;

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
