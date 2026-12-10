export function InvoiceLink({
  kind,
  id,
  className = "inline-flex rounded-full bg-[#0139B2] px-3 py-1 text-xs font-semibold text-white shadow-[0_8px_16px_-10px_rgba(1,57,178,0.8)]",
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
