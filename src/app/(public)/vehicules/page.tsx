import type { Metadata } from "next";

import { CatalogView } from "@/components/vehicles/catalog-view";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "Recherche de véhicules à la location et à la vente.",
};

export default function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <CatalogView
      title="Catalogue"
      intro="Recherchez une marque ou un modèle, puis filtrez par type d’offre."
      action="/vehicules"
      showOffer
      searchParams={searchParams}
      emptyReady="Aucun véhicule ne correspond à cette recherche."
    />
  );
}
