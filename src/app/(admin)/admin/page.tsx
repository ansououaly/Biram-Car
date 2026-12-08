import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { canOpenAdminPath } from "@/lib/auth/access";
import { getAuthState } from "@/lib/auth/session";
import { getDashboardOverview } from "@/lib/admin/queries";
import { formatMonth, formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Tableau de bord",
  description: "Indicateurs de location et de vente.",
};

const SHORTCUTS = [
  { href: "/admin/vehicules", label: "Véhicules" },
  { href: "/admin/reservations", label: "Réservations" },
  { href: "/admin/ventes", label: "Ventes" },
  { href: "/admin/paiements", label: "Paiements" },
  { href: "/admin/depenses", label: "Dépenses" },
] as const;

const RESULT_TONE = {
  surplus: {
    surface: "border-emerald-200 bg-emerald-50",
    label: "text-emerald-800",
    value: "text-emerald-950",
    note: "text-emerald-900/80",
  },
  deficit: {
    surface: "border-rose-200 bg-rose-50",
    label: "text-rose-800",
    value: "text-rose-950",
    note: "text-rose-900/80",
  },
  balance: {
    surface: "border-slate-200 bg-slate-50",
    label: "text-slate-700",
    value: "text-slate-950",
    note: "text-slate-700",
  },
} as const;

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Calcul des indicateurs…</p>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const [result, auth] = await Promise.all([getDashboardOverview(), getAuthState()]);

  if (!result.ok) {
    return (
      <ModuleFrame
        title="Tableau de bord"
        description="Indicateurs calculés à partir des véhicules, des paiements encaissés et des dépenses."
      >
        <QueryMessage message={result.message} />
      </ModuleFrame>
    );
  }

  const { stats, months } = result;
  const revenue = stats.rental_revenue + stats.sale_revenue;
  const rentalShare = revenue === 0 ? null : Math.round((stats.rental_revenue / revenue) * 100);
  const points = months.map((point) => ({
    month: formatMonth(point.month),
    location: point.rental_revenue,
    vente: point.sale_revenue,
  }));
  const otherVehicles = Math.max(0, stats.total_vehicles - stats.available_vehicles - stats.rented_vehicles - stats.sold_vehicles);
  const resultKey = stats.estimated_profit > 0 ? "surplus" : stats.estimated_profit < 0 ? "deficit" : "balance";
  const resultLabel = resultKey === "surplus" ? "Excédent" : resultKey === "deficit" ? "Déficit" : "Équilibre";
  const resultTone = RESULT_TONE[resultKey];
  const shortcuts =
    auth.status === "staff" ? SHORTCUTS.filter((item) => canOpenAdminPath(auth, item.href)) : [];

  return (
    <section className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Pilotage</p>
          <h1 className="mt-2 text-3xl text-primary">Tableau de bord</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {auth.status === "staff" ? `${auth.fullName}. ` : ""}
            Les recettes viennent des paiements encaissés. Le résultat retire les dépenses.
          </p>
        </div>
        {shortcuts.length > 0 ? (
          <nav className="flex flex-wrap gap-2" aria-label="Accès rapides">
            {shortcuts.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      <div className="grid gap-4 lg:grid-cols-5">
        <article className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-8 lg:col-span-3 ${resultTone.surface}`}>
          <div>
            <p className={`text-xs font-semibold tracking-[0.16em] uppercase ${resultTone.label}`}>{resultLabel}</p>
            <p className={`mt-4 font-heading text-4xl tracking-tight sm:text-5xl ${resultTone.value}`}>{formatPrice(stats.estimated_profit)}</p>
            <p className={`mt-3 max-w-sm text-sm ${resultTone.note}`}>Recettes encaissées moins les dépenses enregistrées.</p>
          </div>
          <dl className="mt-8 grid gap-3 sm:grid-cols-3">
            <MoneyItem label="Locations" value={formatPrice(stats.rental_revenue)} swatch="bg-emerald-700" tone="border-emerald-200 text-emerald-950" />
            <MoneyItem label="Ventes" value={formatPrice(stats.sale_revenue)} swatch="bg-orange-700" tone="border-orange-200 text-orange-950" />
            <MoneyItem label="Dépenses" value={formatPrice(stats.total_expenses)} swatch="bg-rose-700" tone="border-rose-200 text-rose-950" />
          </dl>
        </article>

        <article className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 lg:col-span-2">
          <div>
            <h2 className="text-lg text-primary">Recettes</h2>
            <p className="mt-1 text-sm text-muted-foreground">Part des encaissements.</p>
            <p className="mt-6 font-heading text-3xl tracking-tight text-primary">{formatPrice(revenue)}</p>
          </div>
          <div className="mt-6">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {rentalShare === null ? null : (
                <>
                  <span className="bg-emerald-700" style={{ width: `${rentalShare}%` }} />
                  <span className="bg-orange-700" style={{ width: `${100 - rentalShare}%` }} />
                </>
              )}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <ShareItem label="Locations" value={rentalShare === null ? "—" : `${rentalShare} %`} swatch="bg-emerald-700" />
              <ShareItem label="Ventes" value={rentalShare === null ? "—" : `${100 - rentalShare} %`} swatch="bg-orange-700" />
            </dl>
          </div>
        </article>
      </div>

      <article className="rounded-3xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg text-primary">Parc</h2>
            <p className="mt-1 text-sm text-muted-foreground">{stats.total_vehicles} véhicule{stats.total_vehicles > 1 ? "s" : ""} au total.</p>
          </div>
          <p className={`text-sm ${stats.pending_rentals > 0 ? "font-medium text-amber-800" : "text-muted-foreground"}`}>
            {stats.pending_rentals} location{stats.pending_rentals > 1 ? "s" : ""} en attente
          </p>
        </div>
        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-muted">
          <FleetSegment count={stats.available_vehicles} total={stats.total_vehicles} className="bg-sky-700" />
          <FleetSegment count={stats.rented_vehicles} total={stats.total_vehicles} className="bg-emerald-600" />
          <FleetSegment count={stats.sold_vehicles} total={stats.total_vehicles} className="bg-orange-600" />
          <FleetSegment count={otherVehicles} total={stats.total_vehicles} className="bg-slate-500" />
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FleetItem label="Disponibles" value={stats.available_vehicles} swatch="bg-sky-700" />
          <FleetItem label="En location" value={stats.rented_vehicles} swatch="bg-emerald-600" />
          <FleetItem label="Vendus" value={stats.sold_vehicles} swatch="bg-orange-600" />
          <FleetItem label="Autres" value={otherVehicles} swatch="bg-slate-500" />
        </dl>
      </article>

      <article className="rounded-3xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg text-primary">Recettes mensuelles</h2>
            <p className="mt-1 text-sm text-muted-foreground">Locations et ventes encaissées, mois par mois.</p>
          </div>
          <p className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-emerald-700" />Locations</span>
            <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-orange-700" />Ventes</span>
          </p>
        </div>
        <div className="mt-6">
          {points.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune recette enregistrée.</p>
          ) : (
            <RevenueChart points={points} />
          )}
        </div>
      </article>
    </section>
  );
}

function MoneyItem({
  label,
  value,
  swatch,
  tone,
}: {
  label: string;
  value: string;
  swatch: string;
  tone: string;
}) {
  return (
    <div className={`rounded-2xl border bg-white px-3 py-3 ${tone}`}>
      <dt className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
        <span className={`size-2.5 rounded-full ${swatch}`} />
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  );
}

function ShareItem({ label, value, swatch }: { label: string; value: string; swatch: string }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-muted-foreground">
        <span className={`size-2.5 rounded-full ${swatch}`} />
        {label}
      </dt>
      <dd className="mt-1 font-medium text-primary">{value}</dd>
    </div>
  );
}

function FleetItem({ label, value, swatch }: { label: string; value: number; swatch: string }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className={`size-2.5 rounded-full ${swatch}`} />
        {label}
      </dt>
      <dd className="mt-1 font-heading text-2xl text-primary">{value}</dd>
    </div>
  );
}

function FleetSegment({ count, total, className }: { count: number; total: number; className: string }) {
  if (count <= 0 || total <= 0) {
    return null;
  }

  return <span className={className} style={{ width: `${(count / total) * 100}%` }} />;
}
