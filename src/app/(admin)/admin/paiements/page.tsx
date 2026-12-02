import type { Metadata } from "next";
import { Suspense } from "react";

import { PendingButton } from "@/components/admin/confirm-form";
import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import {
  listAdminRentals,
  listAdminSales,
  listPaymentFollowUp,
  type PaymentBalance,
  type PaymentFollowUp,
} from "@/lib/admin/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { PAYMENT_KIND_LABELS, PAYMENT_STATUS_LABELS, RENTAL_STATUS_LABELS, SALE_STATUS_LABELS } from "@/lib/vehicles/labels";
import { PAYMENT_KINDS, PAYMENT_STATUSES, type PaymentStatus } from "@/types/domain";
import { createPayment, updatePayment } from "@/app/(admin)/admin/paiements/actions";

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
  const [followUp, rentals, sales] = await Promise.all([
    listPaymentFollowUp(),
    listAdminRentals(),
    listAdminSales(),
  ]);
  const unpaid = followUp.ok ? followUp.rows.filter((row) => row.balance === "unpaid").length : 0;
  const partial = followUp.ok ? followUp.rows.filter((row) => row.balance === "partial").length : 0;

  return (
    <ModuleFrame
      title="Paiements"
      description="Chaque versement payé s'ajoute au précédent. Le reste diminue automatiquement jusqu'au solde."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      {!followUp.ok ? <QueryMessage message={followUp.message} /> : null}
      {followUp.ok ? (
        <div className="flex flex-wrap gap-3 text-sm">
          <p className="rounded-full bg-destructive/10 px-3 py-1 font-medium text-destructive">
            {`${unpaid} non payé${unpaid > 1 ? "s" : ""}`}
          </p>
          <p className="rounded-full bg-orange-100 px-3 py-1 font-medium text-orange-800">
            {`${partial} partiel${partial > 1 ? "s" : ""}`}
          </p>
          <p className="self-center text-xs text-muted-foreground">Rouge : non payé. Orange : partiel. Vert : soldé.</p>
        </div>
      ) : null}
      {followUp.ok && followUp.rows.length === 0 ? <QueryMessage message="Aucun dossier à encaisser." /> : null}
      {followUp.ok
        ? followUp.rows.map((row) => <DossierLedger key={row.id} dossier={row} />)
        : null}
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
      {followUp.ok && followUp.unlinked && followUp.unlinked.length > 0 ? (
        <>
          <h2 className="text-2xl text-primary">Paiements sans dossier</h2>
          <DataTable
            columns={["Montant", "Statut", "Payé le", "Modifier"]}
            rows={followUp.unlinked.map((row) => ({
              id: row.id,
              cells: [
                formatPrice(row.amount),
                <StatusBadge key="status" label={PAYMENT_STATUS_LABELS[row.status]} tone={paymentTone(row.status)} />,
                row.paid_at ? formatDate(row.paid_at) : "—",
                <PaymentEditor
                  key="edit"
                  id={row.id}
                  amount={row.amount}
                  status={row.status}
                  paidAt={row.paid_at}
                  label="ce paiement"
                />,
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function DossierLedger({ dossier }: { dossier: PaymentFollowUp }) {
  const remainder = dossier.expected == null ? null : Math.max(dossier.expected - dossier.received, 0);
  const statusLabel =
    dossier.kind === "rental"
      ? RENTAL_STATUS_LABELS[dossier.status as keyof typeof RENTAL_STATUS_LABELS]
      : SALE_STATUS_LABELS[dossier.status as keyof typeof SALE_STATUS_LABELS];

  return (
    <article className={`grid gap-4 rounded-3xl p-5 sm:p-7 ${BALANCE_SURFACE[dossier.balance]}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl text-primary">{dossier.customer}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {dossier.kind === "rental" ? "Location" : "Vente"} · {dossier.vehicle} · {statusLabel}
          </p>
          {dossier.startDate && dossier.endDate ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDate(dossier.startDate)} → {formatDate(dossier.endDate)}
              {dossier.days != null ? ` · ${dossier.days} jour${dossier.days > 1 ? "s" : ""}` : ""}
            </p>
          ) : null}
        </div>
        <StatusBadge label={BALANCE_LABELS[dossier.balance]} tone={balanceTone(dossier.balance)} />
      </div>
      <p className="text-sm text-foreground">{calculationText(dossier)}</p>
      <dl className="grid gap-3 sm:grid-cols-3">
        <SummaryItem label="Dû" value={dossier.expected == null ? "—" : formatPrice(dossier.expected)} />
        <SummaryItem label="Cumul encaissé" value={formatPrice(dossier.received)} />
        <SummaryItem label="Reste" value={remainder == null ? "—" : formatPrice(remainder)} />
      </dl>
      {dossier.installments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun versement. Le reste est égal au montant dû.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="py-2 pr-3 font-medium">N°</th>
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Versement</th>
                <th className="py-2 pr-3 font-medium">Statut</th>
                <th className="py-2 pr-3 font-medium">Cumul</th>
                <th className="py-2 pr-3 font-medium">Reste</th>
                <th className="py-2 font-medium">Modifier</th>
              </tr>
            </thead>
            <tbody>
              {dossier.installments.map((payment, index) => (
                <tr key={payment.id} className="border-t border-foreground/10 align-top">
                  <td className="py-3 pr-3">{index + 1}</td>
                  <td className="py-3 pr-3">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                  <td className="py-3 pr-3">{formatPrice(payment.amount)}</td>
                  <td className="py-3 pr-3">
                    <StatusBadge label={PAYMENT_STATUS_LABELS[payment.status]} tone={paymentTone(payment.status)} />
                    {payment.counted ? null : (
                      <p className="mt-1 text-xs text-muted-foreground">Hors cumul</p>
                    )}
                  </td>
                  <td className="py-3 pr-3">{payment.cumulative == null ? "—" : formatPrice(payment.cumulative)}</td>
                  <td className="py-3 pr-3">{payment.remaining == null ? "—" : formatPrice(payment.remaining)}</td>
                  <td className="py-3">
                    <PaymentEditor
                      id={payment.id}
                      amount={payment.amount}
                      status={payment.status}
                      paidAt={payment.paidAt}
                      label={`${dossier.customer}, versement ${index + 1}`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

function calculationText(dossier: PaymentFollowUp) {
  if (dossier.kind === "rental") {
    if (dossier.dailyPrice == null || dossier.days == null || dossier.expected == null) {
      return "Le prix par jour n'est pas renseigné. Les versements payés sont cumulés, mais le reste ne peut pas être calculé.";
    }

    return `${formatPrice(dossier.dailyPrice)} × ${dossier.days} jour${dossier.days > 1 ? "s" : ""} = ${formatPrice(dossier.expected)}`;
  }

  if (dossier.expected == null) {
    return "Le prix de vente n'est pas renseigné. Les versements payés sont cumulés, mais le reste ne peut pas être calculé.";
  }

  return `Prix de vente = ${formatPrice(dossier.expected)}`;
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background px-3 py-2">
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 text-base font-medium text-primary">{value}</dd>
    </div>
  );
}

function PaymentEditor({
  id,
  amount,
  status,
  paidAt,
  label,
}: {
  id: string;
  amount: number;
  status: PaymentStatus;
  paidAt: string | null;
  label: string;
}) {
  return (
    <form action={updatePayment} className="flex min-w-64 flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input
        name="amount"
        type="number"
        min={0}
        defaultValue={amount}
        aria-label={`Montant de ${label}`}
        className={`${controlClass} w-28`}
      />
      <select name="status" defaultValue={status} aria-label={`Statut de ${label}`} className={`${controlClass} w-32`}>
        {PAYMENT_STATUSES.map((value) => (
          <option key={value} value={value}>
            {PAYMENT_STATUS_LABELS[value]}
          </option>
        ))}
      </select>
      <input
        name="paidAt"
        type="date"
        defaultValue={paidAt?.slice(0, 10) ?? ""}
        aria-label={`Date de ${label}`}
        className={`${controlClass} w-36`}
      />
      <PendingButton idle="Enregistrer" />
    </form>
  );
}

const BALANCE_LABELS: Record<PaymentBalance, string> = {
  unpaid: "Non payé",
  partial: "Partiel",
  settled: "Soldé",
  unknown: "Prix non renseigné",
};

const BALANCE_SURFACE: Record<PaymentBalance, string> = {
  unpaid: "border-l-4 border-red-700 bg-red-50 ring-red-200",
  partial: "border-l-4 border-orange-600 bg-orange-50 ring-orange-200",
  settled: "border-l-4 border-emerald-700 bg-emerald-50 ring-emerald-200",
  unknown: "border-l-4 border-amber-600 bg-amber-50 ring-amber-200",
};

function balanceTone(balance: PaymentBalance) {
  if (balance === "unpaid") {
    return "danger" as const;
  }

  if (balance === "partial" || balance === "unknown") {
    return "attention" as const;
  }

  return "neutral" as const;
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
