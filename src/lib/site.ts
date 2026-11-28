import { createSupabasePublicClient } from "@/lib/supabase/public";

export type PublicSiteConfig = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  about: string | null;
  whatsappNumber: string | null;
  whatsappHref: string | null;
};

function clean(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function whatsappFrom(value: string | null | undefined) {
  const digits = value?.replace(/[^\d]/g, "") ?? "";
  return digits.length >= 8 ? digits : null;
}

function withWhatsapp(config: Omit<PublicSiteConfig, "whatsappNumber" | "whatsappHref">, source: string | null | undefined): PublicSiteConfig {
  const whatsappNumber = whatsappFrom(source);

  return {
    ...config,
    whatsappNumber,
    whatsappHref: whatsappNumber ? `https://wa.me/${whatsappNumber}` : null,
  };
}

export function getEnvSiteConfig(): PublicSiteConfig {
  return withWhatsapp(
    {
      name: clean(process.env.NEXT_PUBLIC_COMPANY_NAME) ?? "Biram Car",
      phone: clean(process.env.NEXT_PUBLIC_COMPANY_PHONE),
      email: clean(process.env.NEXT_PUBLIC_COMPANY_EMAIL),
      address: clean(process.env.NEXT_PUBLIC_COMPANY_ADDRESS),
      about: null,
    },
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  );
}

/** La fiche entreprise enregistrée prime sur les variables d'environnement. */
export async function getPublicSiteConfig(): Promise<PublicSiteConfig> {
  const fallback = getEnvSiteConfig();
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return fallback;
  }

  const { data, error } = await supabase
    .from("app_settings")
    .select("company_name, phone, email, whatsapp, address, about")
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return fallback;
  }

  return withWhatsapp(
    {
      name: clean(data.company_name) ?? fallback.name,
      phone: clean(data.phone) ?? fallback.phone,
      email: clean(data.email) ?? fallback.email,
      address: clean(data.address) ?? fallback.address,
      about: clean(data.about),
    },
    data.whatsapp ?? fallback.whatsappNumber,
  );
}
