import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { VehicleGallery } from "@/components/vehicles/vehicle-gallery";
import { VehicleRequestForm } from "@/components/vehicles/vehicle-request-form";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";
import {
  AVAILABILITY_LABELS,
  FUEL_LABELS,
  OFFER_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/vehicles/labels";
import { getPublicVehicle } from "@/lib/vehicles/queries";

type VehiclePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: VehiclePageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getPublicVehicle(id);

  if (result.status !== "ready") {
    return { title: "Véhicule" };
  }

  return {
    title: `${result.vehicle.brand} ${result.vehicle.model}`,
    description: result.vehicle.description.slice(0, 160),
  };
}

export default function VehiclePage({ params }: VehiclePageProps) {
  return (
    <Suspense fallback={<VehicleDetailSkeleton />}>
      <VehicleDetail params={params} />
    </Suspense>
  );
}

async function VehicleDetail({ params }: VehiclePageProps) {
  const { id } = await params;
  const result = await getPublicVehicle(id);

  if (result.status === "missing") {
    notFound();
  }

  if (result.status === "unconfigured") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl text-primary">Fiche véhicule</h1>
        <p className="mt-4 text-muted-foreground">
          La fiche s’affichera lorsque Supabase sera configuré.
        </p>
        <Link href="/vehicules" className="mt-6 inline-flex text-sm font-semibold text-primary">
          Retour au catalogue
        </Link>
      </section>
    );
  }

  if (result.status === "unavailable") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl text-primary">Fiche véhicule</h1>
        <p className="mt-4 text-muted-foreground">Ce véhicule ne peut pas être chargé pour le moment.</p>
      </section>
    );
  }

  const vehicle = result.vehicle;
  const title = `${vehicle.brand} ${vehicle.model}`;

  return (
    <article className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1.3fr_0.7fr]">
      <div>
        <Link href="/vehicules" className="text-sm font-medium text-muted-foreground hover:text-primary">
          Retour au catalogue
        </Link>
        <h1 className="mt-3 text-4xl text-primary">
          {title} <span className="text-muted-foreground">{vehicle.year}</span>
        </h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="secondary">{OFFER_LABELS[vehicle.offer_type]}</Badge>
          <Badge variant={vehicle.availability === "available" ? "action" : "outline"}>
            {AVAILABILITY_LABELS[vehicle.availability]}
          </Badge>
        </div>
        <div className="mt-6">
          <VehicleGallery title={title} images={vehicle.images} />
        </div>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          <Spec label="Catégorie" value={vehicle.category} />
          <Spec label="Transmission" value={TRANSMISSION_LABELS[vehicle.transmission]} />
          <Spec label="Carburant" value={FUEL_LABELS[vehicle.fuel]} />
          <Spec label="Places" value={String(vehicle.seats)} />
          <Spec label="Kilométrage" value={`${new Intl.NumberFormat("fr-FR").format(vehicle.mileage)} km`} />
          <Spec label="Année" value={String(vehicle.year)} />
        </dl>
        <h2 className="mt-10 text-2xl text-primary">Description</h2>
        <p className="mt-3 whitespace-pre-line text-muted-foreground">{vehicle.description}</p>
      </div>
      <aside className="h-fit rounded-2xl bg-card p-6 ring-1 ring-foreground/10">
        <div className="text-lg font-semibold text-foreground">
          {vehicle.rental_price_per_day != null &&
          (vehicle.offer_type === "rental" || vehicle.offer_type === "both") ? (
            <p>
              {formatPrice(vehicle.rental_price_per_day)}
              <span className="font-normal text-muted-foreground"> / jour</span>
            </p>
          ) : null}
          {vehicle.sale_price != null &&
          (vehicle.offer_type === "sale" || vehicle.offer_type === "both") ? (
            <p>{formatPrice(vehicle.sale_price)}</p>
          ) : null}
        </div>
        <h2 className="mt-6 text-xl text-primary">Demande</h2>
        <p className="mt-2 mb-5 text-sm text-muted-foreground">
          La demande est enregistrée en attente. L’équipe confirme la location ou recontacte pour
          l’achat.
        </p>
        <VehicleRequestForm
          vehicleId={vehicle.id}
          offerType={vehicle.offer_type}
          vehicleName={`${vehicle.brand} ${vehicle.model}`}
          dailyPrice={vehicle.rental_price_per_day}
        />
      </aside>
    </article>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10">
      <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

function VehicleDetailSkeleton() {
  return <div className="mx-auto h-[32rem] max-w-6xl animate-pulse px-4 py-12" />;
}
