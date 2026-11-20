import type { Metadata } from "next";
import { Suspense } from "react";

import { controlClass } from "@/components/admin/controls";
import { DataTable, ListNote, ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminUsers } from "@/lib/admin/queries";
import { getAuthState, roleLabel } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { setUserRole } from "@/app/(admin)/admin/utilisateurs/actions";

export const metadata: Metadata = {
  title: "Utilisateurs",
  description: "Comptes autorisés à ouvrir l'administration.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des utilisateurs…</p>}>
      <UserList searchParams={searchParams} />
    </Suspense>
  );
}

async function UserList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const [result, auth] = await Promise.all([listAdminUsers(), getAuthState()]);
  const canEdit = auth.status === "staff" && auth.role === "admin";

  return (
    <ModuleFrame
      title="Utilisateurs"
      description="Un agent ne voit que sa propre fiche. Un administrateur peut changer le rôle des autres comptes."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucun compte enregistré." /> : null}
      {result.ok && result.rows.length > 0 ? (
        <>
          <ListNote shown={result.rows.length} total={result.total} />
          <DataTable
            columns={["Nom", "E-mail", "Téléphone", "Rôle", "Créé le"]}
            rows={result.rows.map((row) => ({
              id: row.id,
              cells: [
                row.full_name,
                row.email,
                row.phone ?? "—",
                canEdit && auth.status === "staff" && auth.userId !== row.id ? (
                  <form key="role" action={setUserRole} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={row.id} />
                    <select name="role" defaultValue={row.role} className={`${controlClass} h-8 w-auto`}>
                      <option value="admin">Administrateur</option>
                      <option value="agent">Agent</option>
                    </select>
                    <button
                      type="submit"
                      className="h-8 rounded-lg border border-border px-2 text-xs font-medium text-primary hover:bg-muted"
                    >
                      Enregistrer
                    </button>
                  </form>
                ) : (
                  <StatusBadge key="role" label={roleLabel(row.role)} tone={row.role === "admin" ? "attention" : "neutral"} />
                ),
                formatDate(row.created_at),
              ],
            }))}
          />
        </>
      ) : null}
    </ModuleFrame>
  );
}
