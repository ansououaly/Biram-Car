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
