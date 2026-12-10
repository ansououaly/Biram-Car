import type { Metadata } from "next";
import { Suspense } from "react";

import { PendingButton } from "@/components/admin/confirm-form";
import { InvoiceLink } from "@/components/admin/invoice-link";
import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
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
  const counts = followUp.ok
    ? {
        unpaid: followUp.rows.filter((row) => row.balance === "unpaid").length,
        partial: followUp.rows.filter((row) => row.balance === "partial").length,
        settled: followUp.rows.filter((row) => row.balance === "settled").length,
        unknown: followUp.rows.filter((row) => row.balance === "unknown").length,
      }
    : null;

  return (
    <ModuleFrame
      title="Paiements"
      description="Chaque versement payé s'ajoute au précédent. Le reste diminue automatiquement jusqu'au solde."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      {!followUp.ok ? <QueryMessage message={followUp.message} /> : null}
      {counts ? (
        <div className="flex flex-wrap gap-2">
          <BalanceCount count={counts.unpaid} singular="non payé" plural="non payés" className="bg-red-700 text-white" />
          <BalanceCount count={counts.partial} singular="partiel" plural="partiels" className="bg-orange-700 text-white" />
          <BalanceCount count={counts.settled} singular="soldé" plural="soldés" className="bg-emerald-700 text-white" />
          <BalanceCount count={counts.unknown} singular="sans prix" plural="sans prix" className="bg-amber-400 text-amber-950" />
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
                <PaymentStatusChip key="status" status={row.status} />,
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

  const progress =
    dossier.expected != null && dossier.expected > 0
      ? Math.min(100, Math.round((dossier.received / dossier.expected) * 100))
      : null;

  return (
    <article className={`overflow-hidden rounded-3xl border bg-white shadow-[0_8px_24px_rgba(28,25,23,0.04)] ${BALANCE_BORDER[dossier.balance]}`}>
      <div className={`flex items-center justify-between gap-3 px-5 py-2.5 sm:px-7 ${BALANCE_BAND[dossier.balance]}`}>
        <p className="text-xs font-semibold tracking-[0.14em] uppercase">{BALANCE_LABELS[dossier.balance]}</p>
        <div className="flex items-center gap-3">
          <p className="text-xs font-medium">{dossier.kind === "rental" ? "Location" : "Vente"}</p>
          <InvoiceLink
            kind={dossier.kind}
            id={dossier.id}
            className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0139B2] shadow-[0_8px_16px_-10px_rgba(1,57,178,0.65)]"
          />
        </div>
      </div>
      <div className="grid gap-5 p-5 sm:p-7">
      <div>
        <h2 className="text-2xl text-primary">{dossier.customer}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {dossier.vehicle} · {statusLabel}
        </p>
        {dossier.startDate && dossier.endDate ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(dossier.startDate)} → {formatDate(dossier.endDate)}
            {dossier.days != null ? ` · ${dossier.days} jour${dossier.days > 1 ? "s" : ""}` : ""}
          </p>
        ) : null}
      </div>
      <p className="text-sm text-foreground">{calculationText(dossier)}</p>
      {progress == null ? null : (
        <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
          <span className={`block h-full ${BALANCE_FILL[dossier.balance]}`} style={{ width: `${progress}%` }} />
        </div>
      )}
      <dl className="grid gap-3 sm:grid-cols-3">
        <SummaryItem label="Dû" value={dossier.expected == null ? "—" : formatPrice(dossier.expected)} tone="border-stone-200 bg-stone-50 text-stone-900" />
        <SummaryItem label="Cumul encaissé" value={formatPrice(dossier.received)} tone="border-emerald-200 bg-emerald-50 text-emerald-950" />
        <SummaryItem label="Reste" value={remainder == null ? "—" : formatPrice(remainder)} tone={BALANCE_REMAINDER[dossier.balance]} emphasis />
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
                    <PaymentStatusChip status={payment.status} />
                    {payment.counted ? null : (
                      <p className="mt-1 text-xs font-medium text-amber-800">Hors cumul</p>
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
      </div>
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

function SummaryItem({
  label,
  value,
  tone,
  emphasis = false,
}: {
  label: string;
  value: string;
  tone: string;
  emphasis?: boolean;
}) {
  return (
    <div className={`rounded-2xl border px-4 py-3 ${tone}`}>
      <dt className="text-xs font-semibold tracking-wide uppercase">{label}</dt>
      <dd className={emphasis ? "mt-1 font-heading text-2xl tracking-tight" : "mt-1 text-base font-semibold"}>{value}</dd>
    </div>
  );
}

function BalanceCount({
  count,
  singular,
  plural,
  className,
}: {
  count: number;
  singular: string;
  plural: string;
  className: string;
}) {
  return (
    <p className={`rounded-full px-3 py-1 text-sm font-semibold ${className}`}>
      {`${count} ${count > 1 ? plural : singular}`}
    </p>
  );
}

function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${PAYMENT_STATUS_STYLE[status]}`}>
      {PAYMENT_STATUS_LABELS[status]}
    </span>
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

const BALANCE_BORDER: Record<PaymentBalance, string> = {
  unpaid: "border-red-200",
  partial: "border-orange-200",
  settled: "border-emerald-200",
  unknown: "border-amber-200",
};

const BALANCE_BAND: Record<PaymentBalance, string> = {
  unpaid: "bg-red-700 text-white",
  partial: "bg-orange-700 text-white",
  settled: "bg-emerald-700 text-white",
  unknown: "bg-amber-400 text-amber-950",
};

const BALANCE_FILL: Record<PaymentBalance, string> = {
  unpaid: "bg-red-600",
  partial: "bg-orange-600",
  settled: "bg-emerald-600",
  unknown: "bg-amber-500",
};

const BALANCE_REMAINDER: Record<PaymentBalance, string> = {
  unpaid: "border-red-200 bg-red-50 text-red-950",
  partial: "border-orange-200 bg-orange-50 text-orange-950",
  settled: "border-emerald-200 bg-emerald-50 text-emerald-950",
  unknown: "border-amber-200 bg-amber-50 text-amber-950",
};

const PAYMENT_STATUS_STYLE: Record<PaymentStatus, string> = {
  paid: "bg-emerald-700 text-white",
  pending: "bg-amber-100 text-amber-950",
  refunded: "bg-rose-100 text-rose-900",
  cancelled: "bg-slate-200 text-slate-800",
};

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
