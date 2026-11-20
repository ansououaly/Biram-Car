"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RevenueChart({
  points,
}: {
  points: { month: string; location: number; vente: number }[];
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} barGap={4}>
          <CartesianGrid stroke="#e1e6ee" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#5c6b7e", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#5c6b7e", fontSize: 12 }} axisLine={false} tickLine={false} width={56} />
          <Tooltip cursor={{ fill: "#e8edf3" }} />
          <Legend />
          <Bar dataKey="location" name="Locations" fill="#059669" radius={[4, 4, 0, 0]} />
          <Bar dataKey="vente" name="Ventes" fill="#ea580c" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
