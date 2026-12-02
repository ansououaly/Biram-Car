import { z } from "zod";

import { STAFF_FUNCTIONS } from "@/lib/auth/access";
import {
  ACCESS_LEVELS,
  ACCESS_MODULES,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  OFFER_TYPES,
  PAYMENT_KINDS,
  PAYMENT_STATUSES,
  TRANSMISSIONS,
  VEHICLE_AVAILABILITIES,
} from "@/types/domain";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Indiquez une date valide.");
const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || isoDate.safeParse(value).success, "Indiquez une date valide.");
const optionalUuid = z
  .string()
  .trim()
  .refine((value) => value === "" || z.uuid().safeParse(value).success, "Référence invalide.");

export type AdminFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialAdminFormState: AdminFormState = { status: "idle" };

export function zodFieldErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === "string" && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
}

export function invalidForm(error: z.ZodError): AdminFormState {
  return {
    status: "error",
    message: "Vérifiez les champs indiqués.",
    fieldErrors: zodFieldErrors(error),
  };
}

const money = z
  .string()
  .trim()
  .regex(/^\d+$/, "Indiquez un montant entier.")
  .refine((value) => Number(value) <= 1_000_000_000, "Le montant est trop élevé.");

export const vehicleFormSchema = z
  .object({
    brand: z.string().trim().min(1, "Indiquez la marque.").max(80, "La marque est trop longue."),
    model: z.string().trim().min(1, "Indiquez le modèle.").max(80, "Le modèle est trop long."),
    year: z.coerce.number().int().min(1950, "Année invalide.").max(2100, "Année invalide."),
    category: z.string().trim().min(1, "Indiquez la catégorie.").max(80, "La catégorie est trop longue."),
    transmission: z.enum(TRANSMISSIONS, { error: "Choisissez une transmission." }),
    fuel: z.enum(FUEL_TYPES, { error: "Choisissez une énergie." }),
    seats: z.coerce.number().int().min(1, "Indiquez le nombre de places.").max(60, "Nombre de places invalide."),
    mileage: z.coerce
      .number()
      .int()
      .min(0, "Indiquez le kilométrage.")
      .max(2_000_000, "Kilométrage invalide."),
    description: z.string().trim().max(4000, "La description est trop longue."),
    offerType: z.enum(OFFER_TYPES, { error: "Choisissez une offre." }),
    availability: z.enum(VEHICLE_AVAILABILITIES, { error: "Choisissez une disponibilité." }),
    rentalPrice: z.string().trim(),
    salePrice: z.string().trim(),
    published: z.boolean(),
  })
  .superRefine((value, context) => {
    const needsRental = value.offerType === "rental" || value.offerType === "both";
    const needsSale = value.offerType === "sale" || value.offerType === "both";

    if (needsRental && !money.safeParse(value.rentalPrice).success) {
      context.addIssue({
        code: "custom",
        path: ["rentalPrice"],
        message: "Indiquez le prix de location par jour.",
      });
    }

    if (needsSale && !money.safeParse(value.salePrice).success) {
      context.addIssue({
        code: "custom",
        path: ["salePrice"],
        message: "Indiquez le prix de vente.",
      });
    }
  });

export const paymentFormSchema = z
  .object({
    kind: z.enum(PAYMENT_KINDS, { error: "Choisissez un type." }),
    amount: money,
    status: z.enum(PAYMENT_STATUSES, { error: "Choisissez un statut." }),
    paidAt: optionalDate,
    rentalRequestId: optionalUuid,
    saleInquiryId: optionalUuid,
  })
  .superRefine((value, context) => {
    const hasRental = value.rentalRequestId !== "";
    const hasSale = value.saleInquiryId !== "";

    if (value.kind === "rental" && !hasRental) {
      context.addIssue({
        code: "custom",
        path: ["rentalRequestId"],
        message: "Reliez ce paiement à une location.",
      });
    }

    if (value.kind === "sale" && !hasSale) {
      context.addIssue({
        code: "custom",
        path: ["saleInquiryId"],
        message: "Reliez ce paiement à une vente.",
      });
    }

    if (value.kind === "other" && (hasRental || hasSale)) {
      context.addIssue({
        code: "custom",
        path: ["kind"],
        message: "Un paiement autre ne se relie ni à une location ni à une vente.",
      });
    }

    if (value.kind === "rental" && hasSale) {
      context.addIssue({
        code: "custom",
        path: ["saleInquiryId"],
        message: "Un paiement de location ne se relie pas à une vente.",
      });
    }

    if (value.kind === "sale" && hasRental) {
      context.addIssue({
        code: "custom",
        path: ["rentalRequestId"],
        message: "Un paiement de vente ne se relie pas à une location.",
      });
    }
  });

export const paymentUpdateSchema = z.object({
  id: z.uuid("Paiement invalide."),
  amount: money,
  status: z.enum(PAYMENT_STATUSES, { error: "Choisissez un statut." }),
  paidAt: optionalDate,
});

export const expenseFormSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES, { error: "Choisissez une catégorie." }),
  amount: money,
  label: z.string().trim().min(2, "Indiquez un libellé.").max(120, "Le libellé est trop long."),
  spentAt: isoDate,
  vehicleId: optionalUuid,
});

export const maintenanceFormSchema = z.object({
  vehicleId: z.uuid("Choisissez un véhicule."),
  title: z.string().trim().min(2, "Indiquez un titre.").max(120, "Le titre est trop long."),
  description: z.string().trim().max(2000, "La description est trop longue."),
  cost: z.string().trim().refine((value) => value === "" || money.safeParse(value).success, "Indiquez un coût entier."),
  performedAt: isoDate,
});

export const maintenanceUpdateSchema = maintenanceFormSchema.extend({
  id: z.uuid("Intervention invalide."),
});

export const settingsFormSchema = z.object({
  id: z.uuid("Fiche invalide."),
  companyName: z.string().trim().min(1, "Indiquez le nom.").max(80, "Le nom est trop long."),
  phone: z.string().trim().max(30, "Le téléphone est trop long."),
  email: z.union([z.literal(""), z.email("Indiquez un e-mail valide.")]),
  whatsapp: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{8,15}$/.test(value), "Indiquez le WhatsApp en chiffres."),
  address: z.string().trim().max(200, "L'adresse est trop longue."),
  about: z.string().trim().max(2000, "La présentation est trop longue."),
});

const staffFunction = z.enum(STAFF_FUNCTIONS, { error: "Choisissez une fonction." });
const optionalAccess = z.union([z.enum(ACCESS_LEVELS), z.literal("")]).optional();

export const staffAccessFields = Object.fromEntries(ACCESS_MODULES.map((module) => [module, optionalAccess])) as Record<
  (typeof ACCESS_MODULES)[number],
  typeof optionalAccess
>;

export const createStaffSchema = z.object({
  fullName: z.string().trim().min(2, "Indiquez le nom.").max(80, "Le nom est trop long."),
  email: z.email("Indiquez un e-mail valide."),
  phone: z.string().trim().max(30, "Le téléphone est trop long."),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(72, "Le mot de passe est trop long."),
  fonction: staffFunction,
  ...staffAccessFields,
});

export const userAccessSchema = z.object({
  id: z.uuid("Compte invalide."),
  fonction: staffFunction,
  ...staffAccessFields,
});

export const adminRentalFormSchema = z
  .object({
    vehicleId: z.uuid("Choisissez un véhicule."),
    fullName: z.string().trim().min(2, "Indiquez le nom.").max(80, "Le nom est trop long."),
    email: z.email("Indiquez un e-mail valide."),
    phone: z.string().trim().min(6, "Indiquez un téléphone.").max(30, "Le téléphone est trop long."),
    startDate: isoDate,
    endDate: isoDate,
    message: z.string().trim().max(2000, "Le message est trop long."),
  })
  .superRefine((value, context) => {
    if (value.endDate < value.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Le retour doit être le jour du départ ou après.",
      });
    }
  });
