"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatPrice } from "@/lib/format";

type Point = { month: string; location: number; vente: number };

export function RevenueChart({ points }: { points: Point[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} barGap={6} barCategoryGap="28%">
          <CartesianGrid stroke="#d6d3d1" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#44403c", fontSize: 12 }} axisLine={false} tickLine={false} dy={8} />
          <YAxis
            tick={{ fill: "#44403c", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={(value: number) =>
              new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(value)
            }
          />
          <Tooltip cursor={{ fill: "#f5f5f4" }} content={<RevenueTooltip />} />
          <Bar dataKey="location" name="Locations" fill="#047857" radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="vente" name="Ventes" fill="#c2410c" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RevenueTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 shadow-lg">
      <p className="font-medium text-stone-600">{label}</p>
      {payload.map((item) => (
        <p key={item.name} className="mt-1">
          <span className="mr-2 inline-block size-1.5 rounded-full" style={{ background: item.color }} />
          {item.name} · {formatPrice(Number(item.value ?? 0))}
        </p>
      ))}
    </div>
  );
}
