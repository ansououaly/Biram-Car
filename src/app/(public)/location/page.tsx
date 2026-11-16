import type { Metadata } from "next";

import { CatalogView } from "@/components/vehicles/catalog-view";

export const metadata: Metadata = {
  title: "Location",
  description: "Véhicules disponibles à la location.",
};

export default function LocationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <CatalogView
      title="Location"
      intro="Véhicules proposés à la location, y compris ceux disponibles à la location et à la vente."
      action="/location"
      offer="rental"
      searchParams={searchParams}
      emptyReady="Aucun véhicule en location ne correspond à cette recherche."
    />
  );
}
