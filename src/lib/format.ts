import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export function formatPrice(amount: number) {
  const currency = process.env.NEXT_PUBLIC_CURRENCY || "XOF";

  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat("fr-FR").format(amount)} ${currency}`;
  }
}

export function formatDate(value: string) {
  const date = parseISO(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return format(date, "d MMM yyyy", { locale: fr });
}

export function formatDateTime(value: string) {
  const date = parseISO(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return format(date, "d MMM yyyy 'à' HH:mm", { locale: fr });
}

export function formatMonth(value: string) {
  const date = parseISO(`${value}-01`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return format(date, "MMM yyyy", { locale: fr });
}
