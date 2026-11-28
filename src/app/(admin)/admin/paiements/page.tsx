import type { Metadata } from "next";
import { Suspense } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ListNote, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminPayments, listAdminRentals, listAdminSales } from "@/lib/admin/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { PAYMENT_KIND_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/vehicles/labels";
import { PAYMENT_KINDS, PAYMENT_STATUSES, type PaymentStatus } from "@/types/domain";
import { createPayment } from "@/app/(admin)/admin/paiements/actions";

export const metadata: Metadata = {
  title: "Paiements",
  description: "Encaissements enregistrés.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminPaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des paiements…</p>}>
      <PaymentList searchParams={searchParams} />
    </Suspense>
  );
}

async function PaymentList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const [result, rentals, sales] = await Promise.all([
    listAdminPayments(),
    listAdminRentals(),
    listAdminSales(),
  ]);

  return (
    <ModuleFrame
      title="Paiements"
      description="Un paiement de location est relié à une demande de location. Un paiement de vente est relié à une demande d'achat. Seuls les paiements au statut payé entrent dans les recettes."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      <FormShell action={createPayment} submitLabel="Enregistrer le paiement">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Type"
            name="kind"
            options={PAYMENT_KINDS.map((value) => [value, PAYMENT_KIND_LABELS[value]])}
          />
          <TextField label="Montant" name="amount" type="number" />
          <SelectField
            label="Statut"
            name="status"
            options={PAYMENT_STATUSES.map((value) => [value, PAYMENT_STATUS_LABELS[value]])}
          />
          <TextField label="Date de paiement" name="paidAt" type="date" />
          <SelectField
            label="Location liée"
            name="rentalRequestId"
            optional
            options={rentals.ok ? rentals.rows.map((row) => [row.id, `${row.customer} — ${row.vehicle}`]) : []}
          />
          <SelectField
            label="Vente liée"
            name="saleInquiryId"
            optional
            options={sales.ok ? sales.rows.map((row) => [row.id, `${row.customer} — ${row.vehicle}`]) : []}
          />
        </div>
      </FormShell>
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucun paiement enregistré." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Type", "Montant", "Statut", "Payé le", "Créé le"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                PAYMENT_KIND_LABELS[row.kind],
                formatPrice(row.amount),
                <StatusBadge key="status" label={PAYMENT_STATUS_LABELS[row.status]} tone={paymentTone(row.status)} />,
                row.paid_at ? formatDate(row.paid_at) : "—",
                formatDate(row.created_at),
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function paymentTone(status: PaymentStatus) {
  if (status === "cancelled" || status === "refunded") {
    return "danger" as const;
  }

  if (status === "pending") {
    return "attention" as const;
  }

  return "neutral" as const;
}

function TextField({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} type={type} className={controlClass} />
    </div>
  );
}

function SelectField({
  label,
  name,
  options,
  optional = false,
}: {
  label: string;
  name: string;
  options: [string, string][];
  optional?: boolean;
}) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <select id={name} name={name} className={controlClass} defaultValue={optional ? "" : options[0]?.[0]}>
        {optional ? <option value="">Aucune</option> : null}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
