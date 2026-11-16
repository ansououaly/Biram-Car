import { z } from "zod";

export const contactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Indiquez votre nom.")
    .max(80, "Le nom est trop long."),
  email: z.email("Indiquez une adresse e-mail valide."),
  phone: z
    .string()
    .trim()
    .max(30, "Le téléphone est trop long.")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .trim()
    .min(2, "Indiquez un sujet.")
    .max(120, "Le sujet est trop long."),
  message: z
    .string()
    .trim()
    .min(10, "Le message doit contenir au moins 10 caractères.")
    .max(2000, "Le message est trop long."),
});

export type ContactInput = z.infer<typeof contactSchema>;
