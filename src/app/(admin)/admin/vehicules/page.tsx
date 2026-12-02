import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DataTable, ListNote, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { VehicleListFilters } from "@/components/admin/vehicle-list-filters";
import { buttonVariants } from "@/components/ui/button";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";
import { firstParam, noticeMessage } from "@/lib/admin/notices";
import { listAdminVehicles, type AdminVehicleFilters } from "@/lib/admin/queries";
import { formatPrice } from "@/lib/format";
import { AVAILABILITY_LABELS, OFFER_LABELS } from "@/lib/vehicles/labels";
import {
  OFFER_TYPES,
  TRANSMISSIONS,
  VEHICLE_AVAILABILITIES,
  type VehicleAvailability,
} from "@/types/domain";
import { setVehiclePublished } from "@/app/(admin)/admin/vehicules/actions";

export const metadata: Metadata = {
  title: "Véhicules",
  description: "Véhicules enregistrés, y compris les brouillons.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminVehiclesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des véhicules…</p>}>
      <VehicleList searchParams={searchParams} />
    </Suspense>
  );
}

async function VehicleList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = readFilters(params);
  const notice = noticeMessage(params.notice);
  const result = await listAdminVehicles(filters);
  const filtering = hasFilters(filters);

  return (
    <ModuleFrame
      title="Véhicules"
      description="Tous les véhicules enregistrés, y compris ceux qui ne sont pas publiés."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/vehicules/nouveau" className={buttonVariants({ variant: "action" })}>
          Nouveau véhicule
        </Link>
      </div>
      {notice ? <QueryMessage message={notice} /> : null}
      <VehicleListFilters filters={filters} />
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? (
        <QueryMessage
          message={filtering ? "Aucun véhicule ne correspond à ces critères." : "Aucun véhicule enregistré."}
        />
      ) : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Photo", "Véhicule", "Année", "Catégorie", "Offre", "Disponibilité", "Location / jour", "Vente", "Publication", "Fiche"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                <VehicleThumbnail key="photo" src={row.coverUrl} alt={`${row.brand} ${row.model}`} />,
                `${row.brand} ${row.model}`,
                String(row.year),
                row.category,
                OFFER_LABELS[row.offer_type],
                <StatusBadge
                  key="availability"
                  label={AVAILABILITY_LABELS[row.availability]}
                  tone={availabilityTone(row.availability)}
                />,
                row.rental_price_per_day === null ? "—" : formatPrice(row.rental_price_per_day),
                row.sale_price === null ? "—" : formatPrice(row.sale_price),
                <form key="publish" action={setVehiclePublished}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="published" value={row.published ? "false" : "true"} />
                  <button
                    type="submit"
                    className="h-8 rounded-lg border border-border px-2 text-xs font-medium text-primary hover:bg-muted"
                  >
                    {row.published ? "Retirer" : "Publier"}
                  </button>
                </form>,
                <Link key="edit" href={`/admin/vehicules/${row.id}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Modifier
                </Link>,
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function VehicleThumbnail({ src, alt }: { src: string | null; alt: string }) {
  if (!src) {
    return (
      <span className="grid h-12 w-16 place-items-center rounded-lg bg-muted text-[10px] text-muted-foreground">
        Sans photo
      </span>
    );
  }

  return <VehiclePhoto src={src} alt={alt} className="h-12 w-16 rounded-lg object-cover" />;
}

function readFilters(params: Record<string, string | string[] | undefined>): AdminVehicleFilters {
  const offer = oneOf(firstParam(params.offer), OFFER_TYPES);
  const transmission = oneOf(firstParam(params.transmission), TRANSMISSIONS);
  const availability = oneOf(firstParam(params.availability), VEHICLE_AVAILABILITIES);
  const published = firstParam(params.published);

  return {
    query: firstParam(params.q)?.trim() || undefined,
    category: firstParam(params.category)?.trim() || undefined,
    offer,
    transmission,
    availability,
    published: published === "true" ? true : published === "false" ? false : undefined,
  };
}

function hasFilters(filters: AdminVehicleFilters) {
  return Boolean(
    filters.query ||
      filters.category ||
      filters.offer ||
      filters.transmission ||
      filters.availability ||
      filters.published !== undefined,
  );
}

function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  if (!value) {
    return undefined;
  }

  return allowed.find((item) => item === value);
}

function availabilityTone(availability: VehicleAvailability) {
  if (availability === "sold" || availability === "unavailable") {
    return "danger" as const;
  }

  if (availability === "rented" || availability === "maintenance") {
    return "attention" as const;
  }

  return "neutral" as const;
}
