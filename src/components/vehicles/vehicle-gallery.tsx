"use client";

import { useState } from "react";

import type { PublicVehicleImage } from "@/lib/vehicles/queries";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";

export function VehicleGallery({
  title,
  images,
}: {
  title: string;
  images: PublicVehicleImage[];
}) {
  const [active, setActive] = useState(0);
  const current = images[active];

  if (!current) {
    return (
      <div className="flex aspect-[16/10] items-end rounded-2xl bg-primary p-6 text-primary-foreground">
        <p className="font-heading text-3xl">{title}</p>
      </div>
    );
  }

  return (
    <div>
      <VehiclePhoto
        src={current.url}
        alt={`${title}, photo ${active + 1} sur ${images.length}`}
        className="aspect-[16/10] w-full rounded-2xl object-cover"
      />
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className={
                  index === active
                    ? "overflow-hidden rounded-lg ring-2 ring-action"
                    : "overflow-hidden rounded-lg ring-1 ring-foreground/10"
                }
                onClick={() => setActive(index)}
              >
                <VehiclePhoto src={image.url} alt="" className="h-16 w-24 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
