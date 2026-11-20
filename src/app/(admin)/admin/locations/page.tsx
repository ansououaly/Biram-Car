import type { Metadata } from "next";
import { Suspense } from "react";

import { DataTable, ListNote, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { StatusActions } from "@/components/admin/status-actions";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminRentals } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { RentalStatus } from "@/types/domain";
import { setRentalStatus } from "@/app/(admin)/admin/locations/actions";

export const metadata: Metadata = {
  title: "Locations",
  description: "Demandes de location.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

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
    { value: "cancelled", label: "Annuler" },
  ],
  completed: [],
  cancelled: [],
};

export default function AdminRentalsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des locations…</p>}>
      <RentalList searchParams={searchParams} />
    </Suspense>
  );
}

async function RentalList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const result = await listAdminRentals();

  return (
    <ModuleFrame title="Locations" description="Demandes de location et leur statut. La confirmation reste une action de l'équipe.">
      {notice ? <QueryMessage message={notice} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucune demande de location." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Véhicule", "Client", "Départ", "Retour", "Statut", "Action"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                row.vehicle,
                row.customer,
                formatDate(row.startDate),
                formatDate(row.endDate),
                <StatusBadge key="status" label={RENTAL_STATUS_LABELS[row.status]} tone={rentalTone(row.status)} />,
                <StatusActions key="action" action={setRentalStatus} id={row.id} options={RENTAL_ACTIONS[row.status]} />,
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function rentalTone(status: RentalStatus) {
  if (status === "cancelled") {
    return "danger" as const;
  }

  if (status === "pending") {
    return "attention" as const;
  }

  return "neutral" as const;
}
