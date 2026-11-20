import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Indiquez une adresse e-mail valide."),
  password: z
    .string()
    .min(6, "Le mot de passe doit contenir au moins 6 caractères.")
    .max(72, "Le mot de passe est trop long."),
});

export type LoginInput = z.infer<typeof loginSchema>;
