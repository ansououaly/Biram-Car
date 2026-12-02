import { listPublicVehicles, type VehicleQuery } from "@/lib/vehicles/queries";
import { VehicleGrid } from "@/components/vehicles/vehicle-card";

export async function VehicleResults({
  filters,
  emptyReady,
}: {
  filters: VehicleQuery;
  emptyReady: string;
}) {
  const result = await listPublicVehicles(filters);

  if (result.status === "unconfigured") {
    return (
      <p className="rounded-3xl bg-card px-6 py-10 text-center text-muted-foreground ring-1 ring-foreground/10">
        Le catalogue s’affichera ici dès que Supabase sera configuré. Aucun véhicule fictif n’est
        présenté.
      </p>
    );
  }

  if (result.status === "unavailable") {
    return (
      <p className="rounded-3xl bg-card px-6 py-10 text-center text-muted-foreground ring-1 ring-foreground/10">
        Les véhicules ne peuvent pas être chargés pour le moment.
      </p>
    );
  }

  if (result.vehicles.length === 0) {
    return (
      <p className="rounded-3xl bg-card px-6 py-10 text-center text-muted-foreground ring-1 ring-foreground/10">
        {emptyReady}
      </p>
    );
  }

  return <VehicleGrid vehicles={result.vehicles} />;
}
