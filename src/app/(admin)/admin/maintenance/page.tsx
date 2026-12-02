import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { DataTable, ListNote, ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";
import { firstParam, noticeMessage } from "@/lib/admin/notices";
import { listAdminMaintenance, listAdminVehicles, type AdminMaintenanceRow } from "@/lib/admin/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { createMaintenance, updateMaintenance } from "@/app/(admin)/admin/maintenance/actions";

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
  const editing = result.ok ? result.rows.find((row) => row.id === firstParam(params.intervention)) : undefined;

  return (
    <ModuleFrame title="Maintenance" description="Une intervention avec un coût crée aussi une dépense de maintenance. Ce montant entre alors dans le résultat.">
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
      {editing && vehicles.ok ? (
        <FormShell action={updateMaintenance} submitLabel="Enregistrer la modification">
          <h2 className="text-2xl text-primary">Modifier l'intervention</h2>
          <input type="hidden" name="id" value={editing.id} />
          <MaintenanceFields
            vehicles={vehicleOptions(vehicles.rows, editing)}
            record={editing}
          />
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
            columns={["Photo", "Véhicule", "Intervention", "Coût", "Date", "Fiche"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                <VehicleThumbnail key="photo" src={row.coverUrl} alt={row.vehicle} />,
                row.vehicle,
                row.title,
                row.cost === null ? "—" : formatPrice(row.cost),
                formatDate(row.performed_at),
                <Link
                  key="edit"
                  href={`/admin/maintenance?intervention=${row.id}`}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Modifier
                </Link>,
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}

function vehicleOptions(
  vehicles: { id: string; brand: string; model: string }[],
  editing: AdminMaintenanceRow,
) {
  const options = vehicles.map((row) => ({ id: row.id, label: `${row.brand} ${row.model}` }));

  if (!options.some((row) => row.id === editing.vehicleId)) {
    options.unshift({ id: editing.vehicleId, label: editing.vehicle });
  }

  return options;
}

function MaintenanceFields({
  vehicles,
  record,
}: {
  vehicles: { id: string; label: string }[];
  record?: AdminMaintenanceRow;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={fieldClass}>
          <label className={labelClass} htmlFor={record ? "edit-vehicleId" : "vehicleId"}>
            Véhicule
          </label>
          <select
            id={record ? "edit-vehicleId" : "vehicleId"}
            name="vehicleId"
            className={controlClass}
            defaultValue={record?.vehicleId ?? vehicles[0]?.id}
          >
            {vehicles.map((row) => (
              <option key={row.id} value={row.id}>
                {row.label}
              </option>
            ))}
          </select>
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor={record ? "edit-title" : "title"}>
            Titre
          </label>
          <input id={record ? "edit-title" : "title"} name="title" defaultValue={record?.title} className={controlClass} />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor={record ? "edit-cost" : "cost"}>
            Coût
          </label>
          <input
            id={record ? "edit-cost" : "cost"}
            name="cost"
            type="number"
            defaultValue={record?.cost ?? ""}
            className={controlClass}
          />
        </div>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor={record ? "edit-performedAt" : "performedAt"}>
            Date
          </label>
          <input
            id={record ? "edit-performedAt" : "performedAt"}
            name="performedAt"
            type="date"
            defaultValue={record?.performed_at.slice(0, 10)}
            className={controlClass}
          />
        </div>
      </div>
      <div className={fieldClass}>
        <label className={labelClass} htmlFor={record ? "edit-description" : "description"}>
          Description
        </label>
        <textarea
          id={record ? "edit-description" : "description"}
          name="description"
          defaultValue={record?.description ?? ""}
          className={`${controlClass} min-h-24 py-2`}
        />
      </div>
    </>
  );
}

function VehicleThumbnail({ src, alt }: { src: string | null; alt: string }) {
  if (!src) {
    return (
      <span className="grid h-12 w-16 place-items-center rounded-lg bg-muted text-[10px] text-muted-foreground">
        Sans photo
      </span>
    );
  }

  return <VehiclePhoto src={src} alt={alt} className="h-12 w-16 rounded-lg object-cover" />;
}
