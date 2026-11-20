import type { Metadata } from "next";
import { Suspense } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ListNote, ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminExpenses, listAdminVehicles } from "@/lib/admin/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/vehicles/labels";
import { EXPENSE_CATEGORIES } from "@/types/domain";
import { createExpense } from "@/app/(admin)/admin/depenses/actions";

export const metadata: Metadata = {
  title: "Dépenses",
  description: "Charges enregistrées.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminExpensesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des dépenses…</p>}>
      <ExpenseList searchParams={searchParams} />
    </Suspense>
  );
}

async function ExpenseList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const [result, vehicles] = await Promise.all([listAdminExpenses(), listAdminVehicles()]);

  return (
    <ModuleFrame title="Dépenses" description="Charges qui réduisent le résultat estimé de la vue d'ensemble.">
      {notice ? <QueryMessage message={notice} /> : null}
      <FormShell action={createExpense} submitLabel="Enregistrer la dépense">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="label">
              Libellé
            </label>
            <input id="label" name="label" className={controlClass} />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="category">
              Catégorie
            </label>
            <select id="category" name="category" className={controlClass} defaultValue={EXPENSE_CATEGORIES[0]}>
              {EXPENSE_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {EXPENSE_CATEGORY_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="amount">
              Montant
            </label>
            <input id="amount" name="amount" type="number" className={controlClass} />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="spentAt">
              Date
            </label>
            <input id="spentAt" name="spentAt" type="date" className={controlClass} />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="vehicleId">
              Véhicule
            </label>
            <select id="vehicleId" name="vehicleId" className={controlClass} defaultValue="">
              <option value="">Aucun</option>
              {vehicles.ok
                ? vehicles.rows.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.brand} {row.model}
                    </option>
                  ))
                : null}
            </select>
          </div>
        </div>
      </FormShell>
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucune dépense enregistrée." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Libellé", "Catégorie", "Montant", "Date", "Véhicule"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                row.label,
                EXPENSE_CATEGORY_LABELS[row.category],
                formatPrice(row.amount),
                formatDate(row.spent_at),
                row.vehicle ?? "—",
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}
