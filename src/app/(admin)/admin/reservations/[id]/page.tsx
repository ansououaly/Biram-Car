import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/admin/back-link";
import { ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { StatusActions } from "@/components/admin/status-actions";
import { noticeMessage } from "@/lib/admin/notices";
import { getAdminReservation } from "@/lib/admin/queries";
import { formatDate, formatDateTime } from "@/lib/format";
import { AVAILABILITY_LABELS, RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { RentalStatus, VehicleAvailability } from "@/types/domain";
import { businessToday } from "@/lib/admin/calendar";
import { setRentalStatus, startDueRentals } from "@/app/(admin)/admin/locations/actions";

type ReservationPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const RENTAL_ACTIONS: Record<RentalStatus, { value: string; label: string }[]> = {
  pending: [
    { value: "confirmed", label: "Confirmer" },
    { value: "cancelled", label: "Refuser" },
  ],
  confirmed: [
    { value: "in_progress", label: "Démarrer" },
    { value: "cancelled", label: "Annuler" },
  ],
  in_progress: [
    { value: "completed", label: "Clôturer" },
    { value: "confirmed", label: "Pas en service" },
    { value: "cancelled", label: "Annuler" },
  ],
  completed: [],
  cancelled: [],
};

export const metadata: Metadata = {
  title: "Réservation",
  description: "Détail d'une demande de location.",
};

export default function ReservationPage({ params, searchParams }: ReservationPageProps) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement de la réservation…</p>}>
      <ReservationDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ReservationDetail({ params, searchParams }: ReservationPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  await startDueRentals();
  const result = await getAdminReservation(id);
  const today = businessToday();
  const notice = noticeMessage(query.notice);

  if (!result.ok && result.status === "missing") {
    notFound();
  }

  if (!result.ok) {
    return (
      <ModuleFrame title="Réservation" description="La demande n'a pas pu être chargée.">
        <QueryMessage message="Les données de la réservation n'ont pas pu être lues." />
      </ModuleFrame>
    );
  }

  const reservation = result.reservation;

  return (
    <ModuleFrame title={reservation.vehicle} description="Demande de location et coordonnées du client.">
      <BackLink href="/admin/reservations">Retour aux réservations</BackLink>
      {notice ? <QueryMessage message={notice} /> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="grid gap-3 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl text-primary">Séjour</h2>
            <StatusBadge label={RENTAL_STATUS_LABELS[reservation.status]} tone={reservation.status === "cancelled" ? "danger" : reservation.status === "pending" ? "attention" : "neutral"} />
          </div>
          <p className="text-sm text-foreground">Départ : {formatDate(reservation.startDate)}</p>
          <p className="text-sm text-foreground">Retour : {formatDate(reservation.endDate)}</p>
          {stayNote(reservation, today)}
          <p className="text-sm text-muted-foreground">Demandée le {formatDate(reservation.createdAt)}</p>
          {reservation.contractAcceptedAt ? (
            <p className="text-sm text-foreground">
              Contrat {reservation.contractVersion} accepté le {formatDateTime(reservation.contractAcceptedAt)}.{" "}
              <Link href={`/admin/reservations/${reservation.id}/contrat`} className="font-medium text-primary underline-offset-4 hover:underline">
                Télécharger le contrat
              </Link>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Aucun contrat de location enregistré pour cette demande.</p>
          )}
          <p className="text-sm text-foreground">{reservation.message || "Aucun message."}</p>
          <Link href={`/admin/vehicules/${reservation.vehicleId}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Voir le véhicule
          </Link>
        </section>
        <section className="grid gap-3 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <h2 className="text-xl text-primary">Client</h2>
          <p className="text-sm font-medium text-foreground">{reservation.customer}</p>
          <p className="text-sm text-foreground">{reservation.email}</p>
          <p className="text-sm text-foreground">{reservation.phone}</p>
          <Link href={`/admin/clients/${reservation.customerId}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Voir la fiche client
          </Link>
        </section>
      </div>
      <StatusActions
        action={setRentalStatus}
        id={reservation.id}
        options={RENTAL_ACTIONS[reservation.status]}
        returnTo={`/admin/reservations/${reservation.id}`}
      />
    </ModuleFrame>
  );
}

function stayNote(
  reservation: {
    status: RentalStatus;
    startDate: string;
    endDate: string;
    vehicleAvailability: VehicleAvailability | null;
  },
  today: string,
) {
  const due = reservation.startDate <= today && reservation.endDate >= today;

  if (!due) {
    return null;
  }

  if (reservation.status === "in_progress") {
    return (
      <p className="text-sm text-foreground">
        Cette location est en cours depuis la date de départ. Si le véhicule n'est pas sorti, choisissez Pas en service.
      </p>
    );
  }

  if (
    reservation.status === "confirmed" &&
    (reservation.vehicleAvailability === "maintenance" ||
      reservation.vehicleAvailability === "sold" ||
      reservation.vehicleAvailability === "unavailable")
  ) {
    return (
      <p className="text-sm text-foreground">
        {`La date de départ est arrivée. Le véhicule est ${AVAILABILITY_LABELS[reservation.vehicleAvailability].toLowerCase()}, donc la location reste confirmée. Vous pouvez modifier son statut.`}
      </p>
    );
  }

  return null;
}
