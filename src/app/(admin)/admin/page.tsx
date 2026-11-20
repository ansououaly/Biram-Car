import type { Metadata } from "next";
import { Suspense } from "react";

import { ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { getDashboardOverview } from "@/lib/admin/queries";
import { formatMonth, formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Tableau de bord",
  description: "Indicateurs de location et de vente.",
};

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Calcul des indicateurs…</p>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const result = await getDashboardOverview();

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

  const items = [
    { label: "Véhicules", value: String(stats.total_vehicles), bar: "bg-sky-500", valueClass: "text-sky-700" },
    { label: "Disponibles", value: String(stats.available_vehicles), bar: "bg-emerald-500", valueClass: "text-emerald-700" },
    { label: "En location", value: String(stats.rented_vehicles), bar: "bg-blue-500", valueClass: "text-blue-700" },
    { label: "Vendus", value: String(stats.sold_vehicles), bar: "bg-slate-500", valueClass: "text-slate-700" },
    { label: "Locations en attente", value: String(stats.pending_rentals), bar: "bg-amber-500", valueClass: "text-amber-700" },
    { label: "Recettes locations", value: formatPrice(stats.rental_revenue), bar: "bg-emerald-500", valueClass: "text-emerald-700" },
    { label: "Recettes ventes", value: formatPrice(stats.sale_revenue), bar: "bg-orange-500", valueClass: "text-orange-700" },
    { label: "Dépenses", value: formatPrice(stats.total_expenses), bar: "bg-rose-500", valueClass: "text-rose-700" },
    { label: "Résultat estimé", value: formatPrice(stats.estimated_profit), bar: "bg-indigo-500", valueClass: "text-indigo-700" },
  ];

  return (
    <ModuleFrame
      title="Tableau de bord"
      description="Indicateurs calculés à partir des véhicules, des paiements encaissés et des dépenses."
    >
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.label} className="overflow-hidden rounded-xl border border-border bg-card">
            <div className={`h-1 ${item.bar}`} />
            <div className="px-4 py-4">
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{item.label}</dt>
              <dd className={`mt-2 font-heading text-2xl ${item.valueClass}`}>{item.value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-6">
        <h2 className="font-heading text-xl text-foreground">Recettes mensuelles</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {rentalShare === null
            ? "Aucune recette encaissée."
            : `Locations ${rentalShare} %. Ventes ${100 - rentalShare} %.`}
        </p>
        <div className="mt-6">
          {points.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune recette enregistrée.</p>
          ) : (
            <RevenueChart points={points} />
          )}
        </div>
      </section>
    </ModuleFrame>
  );
}
