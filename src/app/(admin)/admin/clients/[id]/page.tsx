import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DataTable, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { getAdminCustomer } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { RentalStatus } from "@/types/domain";

type CustomerPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Client",
  description: "Fiche client et historique des locations.",
};

export default function CustomerPage({ params }: CustomerPageProps) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement du client…</p>}>
      <CustomerDetail params={params} />
    </Suspense>
  );
}

async function CustomerDetail({ params }: CustomerPageProps) {
  const { id } = await params;
  const result = await getAdminCustomer(id);

  if (!result.ok && result.status === "missing") {
    notFound();
  }

  if (!result.ok) {
    return (
      <ModuleFrame title="Client" description="La fiche n'a pas pu être chargée.">
        <QueryMessage message="Les données du client n'ont pas pu être lues." />
      </ModuleFrame>
    );
  }

  const customer = result.customer;

  return (
    <ModuleFrame title={customer.fullName} description="Coordonnées et historique des demandes de location.">
      <Link href="/admin/clients" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Retour aux clients
      </Link>
      <section className="grid gap-2 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:grid-cols-3">
        <p className="text-sm text-foreground">{customer.email}</p>
        <p className="text-sm text-foreground">{customer.phone}</p>
        <p className="text-sm text-muted-foreground">Créé le {formatDate(customer.createdAt)}</p>
      </section>
      <h2 className="text-2xl text-primary">Historique</h2>
      {customer.reservations.length === 0 ? <QueryMessage message="Aucune demande de location pour ce client." /> : null}
      {customer.reservations.length > 0 ? (
        <DataTable
          columns={["Véhicule", "Départ", "Retour", "Statut"]}
          rows={customer.reservations.map((row) => ({
            id: row.id,
            cells: [
              <Link key="vehicle" href={`/admin/reservations/${row.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                {row.vehicle}
              </Link>,
              formatDate(row.startDate),
              formatDate(row.endDate),
              <StatusBadge key="status" label={RENTAL_STATUS_LABELS[row.status]} tone={tone(row.status)} />,
            ],
          }))}
        />
      ) : null}
    </ModuleFrame>
  );
}

function tone(status: RentalStatus) {
  if (status === "cancelled") {
    return "danger" as const;
  }

  if (status === "pending") {
    return "attention" as const;
  }

  return "neutral" as const;
}
