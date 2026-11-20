import type { Metadata } from "next";
import { Suspense } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ListNote, ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminMaintenance, listAdminVehicles } from "@/lib/admin/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { createMaintenance } from "@/app/(admin)/admin/maintenance/actions";

export const metadata: Metadata = {
  title: "Maintenance",
  description: "Interventions enregistrées.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminMaintenancePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement de la maintenance…</p>}>
      <MaintenanceList searchParams={searchParams} />
    </Suspense>
  );
}

async function MaintenanceList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const [result, vehicles] = await Promise.all([listAdminMaintenance(), listAdminVehicles()]);

  return (
    <ModuleFrame title="Maintenance" description="Interventions liées à un véhicule. Leur coût n'entre pas dans les dépenses, sauf si une dépense est aussi enregistrée.">
      {notice ? <QueryMessage message={notice} /> : null}
      {vehicles.ok && vehicles.rows.length > 0 ? (
        <FormShell action={createMaintenance} submitLabel="Enregistrer l'intervention">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="vehicleId">
                Véhicule
              </label>
              <select id="vehicleId" name="vehicleId" className={controlClass} defaultValue={vehicles.ok ? vehicles.rows[0]?.id : ""}>
                {vehicles.ok
                  ? vehicles.rows.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.brand} {row.model}
                      </option>
                    ))
                  : null}
              </select>
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="title">
                Titre
              </label>
              <input id="title" name="title" className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="cost">
                Coût
              </label>
              <input id="cost" name="cost" type="number" className={controlClass} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="performedAt">
                Date
              </label>
              <input id="performedAt" name="performedAt" type="date" className={controlClass} />
            </div>
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="description">
              Description
            </label>
            <textarea id="description" name="description" className={`${controlClass} min-h-24 py-2`} />
          </div>
        </FormShell>
      ) : null}
      {vehicles.ok && vehicles.rows.length === 0 ? (
        <QueryMessage message="Ajoutez un véhicule avant d'enregistrer une intervention." />
      ) : null}
      {!vehicles.ok ? <QueryMessage message={vehicles.message} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucune intervention enregistrée." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Véhicule", "Intervention", "Coût", "Date"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                row.vehicle,
                row.title,
                row.cost === null ? "—" : formatPrice(row.cost),
                formatDate(row.performed_at),
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}
