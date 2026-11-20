import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CustomerFilters } from "@/components/admin/customer-filters";
import { DataTable, ListNote, ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { firstParam } from "@/lib/admin/notices";
import { listAdminCustomers } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Clients",
  description: "Personnes ayant envoyé une demande.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminCustomersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des clients…</p>}>
      <CustomerList searchParams={searchParams} />
    </Suspense>
  );
}

async function CustomerList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = firstParam(params.q)?.trim() || "";
  const result = await listAdminCustomers(query);

  return (
    <ModuleFrame title="Clients" description="Personnes créées lorsqu'une demande de location ou d'achat est envoyée.">
      <CustomerFilters query={query || undefined} />
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucun client enregistré." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Nom", "E-mail", "Téléphone", "Créé le"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                <Link key="name" href={`/admin/clients/${row.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                  {row.full_name}
                </Link>,
                row.email,
                row.phone,
                formatDate(row.created_at),
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}
