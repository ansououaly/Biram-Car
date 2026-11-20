import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { assignLanes, placeBooking } from "@/lib/admin/calendar";
import type { FleetBooking, FleetVehicle } from "@/lib/admin/queries";
import { RENTAL_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { RentalStatus } from "@/types/domain";
import { cn } from "@/lib/utils";

const DAY_WIDTH = 52;
const BAR_HEIGHT = 28;
const BAR_GAP = 6;

const BAR_CLASS: Record<RentalStatus, string> = {
  confirmed: "bg-emerald-600",
  pending: "bg-amber-500",
  in_progress: "bg-blue-600",
  completed: "bg-zinc-500",
  cancelled: "bg-red-600",
};

export function ReservationCalendar({
  month,
  monthLabel,
  today,
  days,
  vehicles,
  bookings,
  truncated,
  previousHref,
  nextHref,
  todayHref,
}: {
  month: string;
  monthLabel: string;
  today: string;
  days: string[];
  vehicles: FleetVehicle[];
  bookings: FleetBooking[];
  truncated: boolean;
  previousHref: string;
  nextHref: string;
  todayHref: string;
}) {
  const width = days.length * DAY_WIDTH;

  return (
    <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-heading text-xl text-foreground capitalize">{monthLabel}</h2>
        <div className="flex items-center gap-2">
          <Link href={todayHref} className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            Aujourd&apos;hui
          </Link>
          <Link href={previousHref} aria-label="Mois précédent" className="inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={nextHref} aria-label="Mois suivant" className="inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted">
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>
      <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {(Object.keys(BAR_CLASS) as RentalStatus[]).map((status) => (
          <li key={status} className="inline-flex items-center gap-2">
            <span className={cn("size-2.5 rounded-full", BAR_CLASS[status])} />
            {RENTAL_STATUS_LABELS[status]}
          </li>
        ))}
      </ul>
      {truncated ? (
        <p className="text-sm text-muted-foreground">Les 500 premières réservations du mois sont affichées.</p>
      ) : null}
      {vehicles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun véhicule de location dans le parc.</p>
      ) : (
        <div className="overflow-x-auto">
          <p className="mb-2 text-xs text-muted-foreground md:hidden">Faites défiler pour voir tous les jours.</p>
          <div className="min-w-max">
            <div className="flex border-b border-border">
              <div className="sticky left-0 z-20 flex w-56 shrink-0 items-end border-r border-border bg-card px-3 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Véhicule
              </div>
              <div className="flex" style={{ width }}>
                {days.map((day) => {
                  const current = day === today;

                  return (
                    <div
                      key={day}
                      className={cn("flex h-14 shrink-0 flex-col items-center justify-center text-xs", current && "bg-accent")}
                      style={{ width: DAY_WIDTH }}
                    >
                      <span className="text-muted-foreground capitalize">{weekday(day)}</span>
                      <span className={cn("mt-1 font-semibold", current && "text-primary")}>{Number(day.slice(8))}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {vehicles.map((vehicle) => {
              const bars = assignLanes(
                bookings.flatMap((booking) => {
                  if (booking.vehicleId !== vehicle.id) {
                    return [];
                  }

                  const place = placeBooking(booking.startDate, booking.endDate, days);

                  if (!place) {
                    return [];
                  }

                  return [{ ...booking, ...place }];
                }),
              );
              const lanes = bars.reduce((highest, bar) => Math.max(highest, bar.lane), -1) + 1;
              const height = Math.max(56, 12 + Math.max(lanes, 1) * (BAR_HEIGHT + BAR_GAP));

              return (
                <div key={vehicle.id} className="flex border-b border-border last:border-b-0">
                  <div className="sticky left-0 z-10 flex w-56 shrink-0 flex-col justify-center border-r border-border bg-card px-3">
                    <p className="truncate text-sm font-medium text-foreground">{vehicle.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{vehicle.detail}</p>
                  </div>
                  <div className="relative" style={{ width, height }}>
                    {days.map((day, index) => (
                      <div
                        key={day}
                        className={cn("absolute inset-y-0 border-r border-border/70", day === today && "bg-accent/70")}
                        style={{ left: index * DAY_WIDTH, width: DAY_WIDTH }}
                      />
                    ))}
                    {bars.map((bar) => (
                      <Link
                        key={bar.id}
                        href={`/admin/reservations/${bar.id}`}
                        title={`${bar.customer} · ${bar.reference} · ${RENTAL_STATUS_LABELS[bar.status]}`}
                        className={cn(
                          "absolute z-10 flex items-center overflow-hidden rounded-md px-2 text-xs font-medium text-white hover:brightness-110",
                          BAR_CLASS[bar.status],
                        )}
                        style={{
                          left: bar.startIndex * DAY_WIDTH + 3,
                          width: (bar.endIndex - bar.startIndex + 1) * DAY_WIDTH - 6,
                          top: 8 + bar.lane * (BAR_HEIGHT + BAR_GAP),
                          height: BAR_HEIGHT,
                        }}
                      >
                        <span className="truncate">
                          {bar.customer} · {bar.reference}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="sr-only">Calendrier de {month}.</p>
    </section>
  );
}

function weekday(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return format(new Date(year, month - 1, day), "EEE", { locale: fr });
}
