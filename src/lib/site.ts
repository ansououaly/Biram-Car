export type PublicSiteConfig = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  whatsappNumber: string | null;
  whatsappHref: string | null;
};

function clean(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function getPublicSiteConfig(): PublicSiteConfig {
  const digits = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/[^\d]/g, "") ?? "";
  const whatsappNumber = digits.length >= 8 ? digits : null;

  return {
    name: clean(process.env.NEXT_PUBLIC_COMPANY_NAME) ?? "Biram Car",
    phone: clean(process.env.NEXT_PUBLIC_COMPANY_PHONE),
    email: clean(process.env.NEXT_PUBLIC_COMPANY_EMAIL),
    address: clean(process.env.NEXT_PUBLIC_COMPANY_ADDRESS),
    whatsappNumber,
    whatsappHref: whatsappNumber ? `https://wa.me/${whatsappNumber}` : null,
  };
}
