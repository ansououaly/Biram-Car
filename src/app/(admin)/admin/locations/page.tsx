import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Locations",
  description: "Les demandes de location sont suivies dans Réservations.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminRentalsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;

    if (first) {
      query.set(key, first);
    }
  }

  const search = query.toString();
  redirect(search ? `/admin/reservations?${search}` : "/admin/reservations");
}
