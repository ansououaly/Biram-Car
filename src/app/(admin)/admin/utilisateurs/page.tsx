import type { Metadata } from "next";
import { Suspense } from "react";

import { PendingButton } from "@/components/admin/confirm-form";
import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { ModuleFrame, QueryMessage, StatusBadge } from "@/components/admin/module-frame";
import { StaffAccessFields } from "@/components/admin/staff-access-fields";
import {
  FUNCTION_ACCESS,
  FUNCTION_LABELS,
  FUNCTION_SUMMARIES,
  STAFF_FUNCTIONS,
  staffDutiesLabel,
  staffFunctionOf,
} from "@/lib/auth/access";
import { noticeMessage } from "@/lib/admin/notices";
import { listAdminUsers, type AdminUserRow } from "@/lib/admin/queries";
import { getAuthState } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { createStaffUser, saveUserAccess } from "@/app/(admin)/admin/utilisateurs/actions";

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
      description="Choisissez une fonction, puis ouvrez une partie de plus si cette personne doit aussi la voir ou la modifier."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && result.rightsReady === false ? (
        <QueryMessage message="Les droits ne sont pas encore dans la base. Exécutez le script des droits dans Supabase. Jusque-là, un agent conserve l'accès complet." />
      ) : null}
      {canEdit ? (
        <FormShell action={createStaffUser} submitLabel="Créer le compte">
          <h2 className="text-2xl text-primary">Nouveau compte</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Nom" name="fullName" />
            <TextField label="E-mail" name="email" type="email" />
            <TextField label="Téléphone" name="phone" />
            <TextField label="Mot de passe" name="password" type="password" />
          </div>
          <StaffAccessFields fonction="clients" access={FUNCTION_ACCESS.clients.access} />
        </FormShell>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-3">
        {STAFF_FUNCTIONS.map((fonction) => (
          <p key={fonction} className="rounded-3xl border border-border bg-card p-5 text-sm leading-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <span className="font-medium text-primary">{FUNCTION_LABELS[fonction]}.</span> {FUNCTION_SUMMARIES[fonction]}
          </p>
        ))}
      </div>
      {result.ok && result.rows.length === 0 ? <QueryMessage message="Aucun compte enregistré." /> : null}
      {result.ok
        ? result.rows.map((row) => (
            <UserCard key={row.id} row={row} canEdit={canEdit && auth.status === "staff" && auth.userId !== row.id} />
          ))
        : null}
    </ModuleFrame>
  );
}

function UserCard({ row, canEdit }: { row: AdminUserRow; canEdit: boolean }) {
  return (
    <article className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl text-primary">{row.full_name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {row.email}
            {row.phone ? ` · ${row.phone}` : ""} · Créé le {formatDate(row.created_at)}
          </p>
        </div>
        <StatusBadge
          label={staffDutiesLabel(row.role, row.access)}
          tone={row.role === "admin" ? "attention" : "neutral"}
        />
      </div>
      {canEdit ? (
        <form action={saveUserAccess} className="grid max-w-sm gap-4">
          <input type="hidden" name="id" value={row.id} />
          <StaffAccessFields fonction={staffFunctionOf(row.role, row.access)} access={row.access} />
          <PendingButton idle="Enregistrer la fonction" />
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">{FUNCTION_SUMMARIES[staffFunctionOf(row.role, row.access)]}</p>
      )}
    </article>
  );
}

function TextField({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <label className={fieldClass}>
      <span className={labelClass}>{label}</span>
      <input name={name} type={type} autoComplete={type === "password" ? "new-password" : "off"} className={controlClass} />
    </label>
  );
}
