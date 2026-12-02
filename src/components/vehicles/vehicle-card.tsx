import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";
import { formatPrice } from "@/lib/format";
import {
  AVAILABILITY_LABELS,
  FUEL_LABELS,
  OFFER_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/vehicles/labels";
import type { PublicVehicle } from "@/lib/vehicles/queries";

export function VehicleCard({ vehicle }: { vehicle: PublicVehicle }) {
  return (
    <article className="overflow-hidden rounded-3xl bg-card text-card-foreground ring-1 ring-foreground/10 transition-shadow hover:shadow-md">
      <Link href={`/vehicules/${vehicle.id}`} className="block">
        {vehicle.cover_url ? (
          <VehiclePhoto
            src={vehicle.cover_url}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="h-52 w-full object-cover"
          />
        ) : (
          <div className="flex h-52 items-end bg-primary px-5 py-4 text-primary-foreground">
            <p className="font-heading text-2xl tracking-tight">
              {vehicle.brand}
              <span className="mt-1 block text-base font-medium text-primary-foreground/80">
                {vehicle.model}
              </span>
            </p>
          </div>
        )}
        <div className="grid gap-3 p-5">
          <h2 className="font-heading text-xl text-primary">
            {vehicle.brand} {vehicle.model}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{OFFER_LABELS[vehicle.offer_type]}</Badge>
            <Badge variant={vehicle.availability === "available" ? "action" : "outline"}>
              {AVAILABILITY_LABELS[vehicle.availability]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {vehicle.year} · {vehicle.category} · {TRANSMISSION_LABELS[vehicle.transmission]} ·{" "}
            {FUEL_LABELS[vehicle.fuel]} · {vehicle.seats} places ·{" "}
            {new Intl.NumberFormat("fr-FR").format(vehicle.mileage)} km
          </p>
          <div className="text-sm font-semibold text-foreground">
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
        </div>
      </Link>
    </article>
  );
}

export function VehicleGrid({ vehicles }: { vehicles: PublicVehicle[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {vehicles.map((vehicle) => (
        <VehicleCard key={vehicle.id} vehicle={vehicle} />
      ))}
    </div>
  );
}

export function VehicleGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-72 animate-pulse rounded-3xl bg-card ring-1 ring-foreground/10" />
      ))}
    </div>
  );
}
