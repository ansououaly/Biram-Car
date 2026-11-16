import { Suspense } from "react";

import { VehicleFilterForm } from "@/components/vehicles/vehicle-filters";
import { VehicleGridSkeleton } from "@/components/vehicles/vehicle-card";
import { VehicleResults } from "@/components/vehicles/vehicle-results";
import { parseCatalogFilters } from "@/lib/vehicles/filters";
import { listFilterOptions, type VehicleQuery } from "@/lib/vehicles/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function CatalogView({
  title,
  intro,
  action,
  offer,
  showOffer = false,
  searchParams,
  emptyReady,
}: {
  title: string;
  intro: string;
  action: string;
  offer?: VehicleQuery["offer"];
  showOffer?: boolean;
  searchParams: SearchParams;
  emptyReady: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl text-primary">{title}</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">{intro}</p>
      <div className="mt-8 rounded-2xl bg-card p-4 ring-1 ring-foreground/10 sm:p-6">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted" />}>
          <CatalogSearch
            action={action}
            offer={offer}
            showOffer={showOffer}
            searchParams={searchParams}
          />
        </Suspense>
      </div>
      <div className="mt-8">
        <Suspense fallback={<VehicleGridSkeleton />}>
          <CatalogResults
            offer={offer}
            showOffer={showOffer}
            searchParams={searchParams}
            emptyReady={emptyReady}
          />
        </Suspense>
      </div>
    </section>
  );
}

async function CatalogSearch({
  action,
  offer,
  showOffer,
  searchParams,
}: {
  action: string;
  offer?: VehicleQuery["offer"];
  showOffer: boolean;
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const filters = parseCatalogFilters(params, offer);
  const options = await listFilterOptions(filters.offer);

  return (
    <VehicleFilterForm action={action} filters={filters} options={options} showOffer={showOffer} />
  );
}

async function CatalogResults({
  offer,
  showOffer,
  searchParams,
  emptyReady,
}: {
  offer?: VehicleQuery["offer"];
  showOffer: boolean;
  searchParams: SearchParams;
  emptyReady: string;
}) {
  const params = await searchParams;
  const filters = parseCatalogFilters(params, showOffer ? undefined : offer);

  return <VehicleResults filters={filters} emptyReady={emptyReady} />;
}
