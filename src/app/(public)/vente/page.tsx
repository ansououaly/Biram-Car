import type { Metadata } from "next";

import { CatalogView } from "@/components/vehicles/catalog-view";

export const metadata: Metadata = {
  title: "Vente",
  description: "Véhicules disponibles à la vente.",
};

export default function SalePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <CatalogView
      title="Vente"
      intro="Véhicules proposés à la vente, y compris ceux disponibles à la location et à la vente."
      action="/vente"
      offer="sale"
      searchParams={searchParams}
      emptyReady="Aucun véhicule en vente ne correspond à cette recherche."
    />
  );
}
