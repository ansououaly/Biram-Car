import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarCheck, CalendarDays, Clock, LogIn, LogOut, Plus, Table2 } from "lucide-react";

import { ReservationCalendar } from "@/components/admin/reservation-calendar";
import { ReservationFilters } from "@/components/admin/reservation-filters";
import { DataTable, ListNote, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { StatusActions } from "@/components/admin/status-actions";
import { businessToday, monthDays, readMonth, shiftMonth } from "@/lib/admin/calendar";
import { firstParam, noticeMessage } from "@/lib/admin/notices";
import {
  getFleetCalendar,
  getReservationPulse,
  listAdminRentals,
  type AdminRentalFilters,
} from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import { RENTAL_STATUSES, type RentalStatus } from "@/types/domain";
import { setRentalStatus } from "@/app/(admin)/admin/locations/actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Réservations",
  description: "Demandes de location et leur suivi.",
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

export default function ReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des réservations…</p>}>
      <ReservationBoard searchParams={searchParams} />
    </Suspense>
  );
}

async function ReservationBoard({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = readFilters(params);
  const today = businessToday();
  const month = readMonth(firstParam(params.month), today);
  const view = firstParam(params.view) === "table" ? "table" : "calendar";
  const days = monthDays(month);
  const notice = noticeMessage(params.notice);
  const [pulse, calendar, table] = await Promise.all([
    getReservationPulse(today),
    view === "calendar" ? getFleetCalendar(days[0], days[days.length - 1]) : Promise.resolve(null),
    view === "table" ? listAdminRentals(filters) : Promise.resolve(null),
  ]);
  const monthLabel = monthTitle(month);
  const tableHref = boardHref("table", month, filters);
  const calendarHref = boardHref("calendar", month, filters);

  return (
    <section className="grid gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl text-foreground">Réservations</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Planning de la flotte et suivi des demandes. La confirmation vérifie les dates déjà prises.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={view === "table" ? calendarHref : tableHref}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
          >
            {view === "table" ? <CalendarDays className="size-4" /> : <Table2 className="size-4" />}
            {view === "table" ? "Vue calendrier" : "Vue tableau"}
          </Link>
          <Link
            href="/admin/reservations/nouvelle"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-action px-4 text-sm font-medium text-action-foreground hover:bg-action/90"
          >
            <Plus className="size-4" />
            Nouvelle réservation
          </Link>
        </div>
      </div>
      {notice ? <QueryMessage message={notice} /> : null}
      {pulse.ok ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon={CalendarCheck} label="Réservations actives" value={pulse.pulse.active} hint="Confirmées et en cours" chipClass="bg-blue-50" iconClass="text-blue-600" />
          <Stat icon={Clock} label="Réservations en attente" value={pulse.pulse.pending} hint="Pas encore confirmées" chipClass="bg-amber-50" iconClass="text-amber-600" />
          <Stat icon={LogOut} label="Départs aujourd'hui" value={pulse.pulse.departuresToday} hint={formatDate(today)} chipClass="bg-sky-50" iconClass="text-sky-600" />
          <Stat icon={LogIn} label="Retours aujourd'hui" value={pulse.pulse.returnsToday} hint={formatDate(today)} chipClass="bg-emerald-50" iconClass="text-emerald-600" />
        </div>
      ) : (
        <QueryMessage message={pulse.message} />
      )}
      {view === "calendar" && calendar ? (
        calendar.ok ? (
          <ReservationCalendar
            month={month}
            monthLabel={monthLabel}
            today={today}
            days={days}
            vehicles={calendar.vehicles}
            bookings={calendar.bookings}
            truncated={calendar.truncated}
            previousHref={boardHref("calendar", shiftMonth(month, -1), filters)}
            nextHref={boardHref("calendar", shiftMonth(month, 1), filters)}
            todayHref={boardHref("calendar", today.slice(0, 7), filters)}
          />
        ) : (
          <QueryMessage message={calendar.message} />
        )
      ) : null}
      {view === "table" && table ? (
        <>
          <ReservationFilters filters={filters} preserved={{ view: "table", month }} />
          {!table.ok ? <QueryMessage message={table.message} /> : null}
          {table.ok && table.rows.length === 0 ? <QueryMessage message="Aucune réservation pour ces critères." /> : null}
          {table.ok && table.rows.length > 0 ? (
            <>
              <ListNote shown={table.rows.length} total={table.total} />
              <DataTable
                columns={["Véhicule", "Client", "Départ", "Retour", "Statut", "Action"]}
                rows={table.rows.map((row) => ({
                  id: row.id,
                  cells: [
                    <Link key="vehicle" href={`/admin/reservations/${row.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                      {row.vehicle}
                    </Link>,
                    row.customer,
                    formatDate(row.startDate),
                    formatDate(row.endDate),
                    <StatusBadge key="status" label={RENTAL_STATUS_LABELS[row.status]} tone={rentalTone(row.status)} />,
                    <StatusActions
                      key="action"
                      action={setRentalStatus}
                      id={row.id}
                      options={RENTAL_ACTIONS[row.status]}
                      returnTo={tableHref}
                    />,
                  ],
                }))}
              />
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  chipClass,
  iconClass,
}: {
  icon: typeof CalendarCheck;
  label: string;
  value: number;
  hint: string;
  chipClass: string;
  iconClass: string;
}) {
  return (
    <article className="rounded-xl border border-border bg-card px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("inline-flex size-9 items-center justify-center rounded-lg", chipClass, iconClass)}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-heading text-3xl text-foreground">{value}</p>
      <p className={cn("mt-1 text-xs text-muted-foreground")}>{hint}</p>
    </article>
  );
}

function boardHref(view: "calendar" | "table", month: string, filters: AdminRentalFilters) {
  const params = new URLSearchParams();

  if (view === "table") {
    params.set("view", "table");
  }

  params.set("month", month);

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  const query = params.toString();

  return query ? `/admin/reservations?${query}` : "/admin/reservations";
}

function monthTitle(month: string) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;

  return format(new Date(year, monthIndex, 1), "MMMM yyyy", { locale: fr });
}

function readFilters(params: Record<string, string | string[] | undefined>): AdminRentalFilters {
  const status = firstParam(params.status);
  const from = firstParam(params.from);
  const to = firstParam(params.to);

  return {
    query: firstParam(params.q)?.trim() || undefined,
    status: RENTAL_STATUSES.find((item) => item === status),
    from: isDate(from) ? from : undefined,
    to: isDate(to) ? to : undefined,
  };
}

function isDate(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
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
