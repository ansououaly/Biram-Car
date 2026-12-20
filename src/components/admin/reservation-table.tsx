import Link from "next/link";

import { ConfirmForm } from "@/components/admin/confirm-form";
import { surfaceClass } from "@/components/admin/controls";
import { StatusActions } from "@/components/admin/status-actions";
import { formatDate } from "@/lib/format";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { AdminRentalRow } from "@/lib/admin/queries";
import type { RentalStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

const STATUS_MARK: Record<RentalStatus, string> = {
  pending: "border-l-amber-500",
  confirmed: "border-l-blue-600",
  in_progress: "border-l-emerald-600",
  completed: "border-l-slate-300",
  cancelled: "border-l-rose-600",
};

const STATUS_CHIP: Record<RentalStatus, string> = {
  pending: "bg-amber-100 text-amber-950",
  confirmed: "bg-blue-100 text-blue-900",
  in_progress: "bg-emerald-100 text-emerald-950",
  completed: "bg-slate-100 text-slate-700",
  cancelled: "bg-rose-100 text-rose-900",
};

export function ReservationTable({
  rows,
  actions,
  action,
  deleteAction,
  returnTo,
}: {
  rows: AdminRentalRow[];
  actions: Record<RentalStatus, { value: string; label: string }[]>;
  action: (formData: FormData) => Promise<void>;
  deleteAction: (formData: FormData) => Promise<void>;
  returnTo: string;
}) {
  return (
    <div className={cn(surfaceClass, "overflow-hidden")}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] border-separate border-spacing-0 text-left">
          <thead>
            <tr className="bg-muted/50 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              <th className="px-5 py-3 font-semibold">Véhicule</th>
              <th className="px-5 py-3 font-semibold">Client</th>
              <th className="px-5 py-3 font-semibold">Séjour</th>
              <th className="px-5 py-3 font-semibold">Statut</th>
              <th className="px-5 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="align-top hover:bg-muted/40">
                <td className={cn("border-t border-t-border border-l-4 px-5 py-4", STATUS_MARK[row.status])}>
                  <Link href={`/admin/reservations/${row.id}`} className="font-heading text-base text-primary hover:underline">
                    {row.vehicle}
                  </Link>
                </td>
                <td className="border-t border-border px-5 py-4 text-sm text-foreground">{row.customer}</td>
                <td className="border-t border-border px-5 py-4 text-sm text-foreground">
                  <span>{formatDate(row.startDate)}</span>
                  <span className="mx-2 text-muted-foreground">→</span>
                  <span>{formatDate(row.endDate)}</span>
                </td>
                <td className="border-t border-border px-5 py-4">
                  <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_CHIP[row.status])}>
                    {RENTAL_STATUS_LABELS[row.status]}
                  </span>
                </td>
                <td className="border-t border-border px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusActions
                      action={action}
                      id={row.id}
                      options={actions[row.status]}
                      returnTo={returnTo}
                      buttonClassName="h-8 rounded-full border border-border bg-background px-3 text-xs font-semibold text-primary hover:bg-muted"
                    />
                    <ConfirmForm
                      action={deleteAction}
                      message={`Supprimer la réservation de ${row.customer} pour ${row.vehicle} ? Les paiements liés resteront enregistrés.`}
                    >
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <button
                        type="submit"
                        className="h-8 rounded-full border border-[#b42318]/25 bg-[#b42318]/10 px-3 text-xs font-semibold text-[#b42318] hover:bg-[#b42318]/15"
                      >
                        Supprimer
                      </button>
                    </ConfirmForm>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
