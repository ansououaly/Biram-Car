export function InvoiceLink({
  kind,
  id,
  className = "inline-flex rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-semibold text-white",
}: {
  kind: "rental" | "sale";
  id: string;
  className?: string;
}) {
  return (
    <a href={`/admin/paiements/facture/${id}?kind=${kind}`} className={className}>
      Facture PDF
    </a>
  );
}
