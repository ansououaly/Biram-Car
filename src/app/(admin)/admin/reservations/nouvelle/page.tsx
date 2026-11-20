import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormShell } from "@/components/admin/form-shell";
import { QueryMessage } from "@/components/admin/module-frame";
import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { listRentalVehicleOptions } from "@/lib/admin/queries";
import { createAdminReservation } from "@/app/(admin)/admin/reservations/actions";

export const metadata: Metadata = {
  title: "Nouvelle réservation",
  description: "Enregistrer une demande de location.",
};

export default function NewReservationPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement du formulaire…</p>}>
      <NewReservationForm />
    </Suspense>
  );
}

async function NewReservationForm() {
  const vehicles = await listRentalVehicleOptions();

  return (
    <section className="grid max-w-3xl gap-6">
      <div>
        <h1 className="text-3xl text-foreground">Nouvelle réservation</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          La demande est créée en attente. Un e-mail déjà connu réutilise le client existant. La confirmation reste une action séparée.
        </p>
      </div>
      <Link href="/admin/reservations" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Retour aux réservations
      </Link>
      {!vehicles.ok ? <QueryMessage message={vehicles.message} /> : null}
      {vehicles.ok && vehicles.vehicles.length === 0 ? (
        <QueryMessage message="Aucun véhicule de location disponible." />
      ) : null}
      {vehicles.ok && vehicles.vehicles.length > 0 ? (
        <FormShell action={createAdminReservation} submitLabel="Enregistrer la demande">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="vehicleId">
              Véhicule
            </label>
            <select id="vehicleId" name="vehicleId" required className={controlClass} defaultValue="">
              <option value="" disabled>
                Choisir un véhicule
              </option>
              {vehicles.vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="fullName">
                Nom du client
              </label>
              <input id="fullName" name="fullName" required className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="email">
                E-mail
              </label>
              <input id="email" name="email" type="email" required className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="phone">
                Téléphone
              </label>
              <input id="phone" name="phone" required className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="startDate">
                Départ
              </label>
              <input id="startDate" name="startDate" type="date" required className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="endDate">
                Retour
              </label>
              <input id="endDate" name="endDate" type="date" required className={controlClass} />
            </div>
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="message">
              Message
            </label>
            <textarea id="message" name="message" rows={4} className={`${controlClass} h-auto py-2`} />
          </div>
        </FormShell>
      ) : null}
    </section>
  );
}
