import type { Metadata } from "next";
import { Suspense } from "react";

import { DataTable, ListNote, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { StatusActions } from "@/components/admin/status-actions";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminSales } from "@/lib/admin/queries";
import { SALE_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { SaleStatus } from "@/types/domain";
import { setSaleStatus } from "@/app/(admin)/admin/ventes/actions";

export const metadata: Metadata = {
  title: "Ventes",
  description: "Demandes d'achat.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SALE_ACTIONS: Record<SaleStatus, { value: string; label: string }[]> = {
  new: [
    { value: "contacted", label: "Contacter" },
    { value: "cancelled", label: "Annuler" },
  ],
  contacted: [
    { value: "negotiation", label: "Négocier" },
    { value: "cancelled", label: "Annuler" },
  ],
  negotiation: [
    { value: "sold", label: "Marquer vendue" },
    { value: "cancelled", label: "Annuler" },
  ],
  sold: [],
  cancelled: [],
};

export default function AdminSalesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des ventes…</p>}>
      <SaleList searchParams={searchParams} />
    </Suspense>
  );
}

async function SaleList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const result = await listAdminSales();

  return (
    <ModuleFrame title="Ventes" description="Demandes d'achat envoyées depuis le catalogue.">
      {notice ? <QueryMessage message={notice} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucune demande d'achat." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Véhicule", "Client", "Statut", "Action"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                row.vehicle,
                row.customer,
                <StatusBadge key="status" label={SALE_STATUS_LABELS[row.status]} tone={saleTone(row.status)} />,
                <StatusActions key="action" action={setSaleStatus} id={row.id} options={SALE_ACTIONS[row.status]} />,
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function saleTone(status: SaleStatus) {
  if (status === "cancelled") {
    return "danger" as const;
  }

  if (status === "new" || status === "negotiation") {
    return "attention" as const;
  }

  return "neutral" as const;
}
