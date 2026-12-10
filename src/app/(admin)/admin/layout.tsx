import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { BackLink } from "@/components/admin/back-link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { QueryMessage } from "@/components/admin/module-frame";
import { SignOutForm } from "@/components/auth/sign-out-form";
import { canAccess, canOpenAdminPath, moduleFromPath, staffDutiesLabel } from "@/lib/auth/access";
import { getAuthState } from "@/lib/auth/session";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-theme flex min-h-full flex-1 flex-col bg-background text-foreground">
      <Suspense
        fallback={
          <main className="grid flex-1 place-items-center bg-background px-4 text-sm text-muted-foreground">
            Vérification de la session…
          </main>
        }
      >
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const auth = await getAuthState();

  if (auth.status === "anonymous") {
    redirect("/auth/login?next=/admin");
  }

  if (auth.status === "unavailable") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16">
        <BrandLogo href="/" size="panel" />
        <h1 className="mt-6 text-3xl text-primary">Administration</h1>
        <p className="mt-3 text-muted-foreground">
          Impossible de vérifier le profil. Appliquez le schéma Supabase, puis reconnectez-vous.
        </p>
        <div className="mt-6">
          <SignOutForm className="h-10 rounded-lg bg-action px-4 text-sm font-medium text-action-foreground" />
        </div>
      </main>
    );
  }

  if (auth.status === "unconfigured") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16">
        <BrandLogo href="/" size="panel" />
        <h1 className="mt-6 text-3xl text-primary">Administration</h1>
        <p className="mt-3 text-muted-foreground">
          La connexion en ligne est inactive. Renseignez la configuration Supabase.
        </p>
        <div className="mt-6">
          <BackLink href="/">Retour au site</BackLink>
        </div>
      </main>
    );
  }

  if (auth.status === "forbidden") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16">
        <BrandLogo href="/" size="panel" />
        <h1 className="mt-6 text-3xl text-primary">Accès refusé</h1>
        <p className="mt-3 text-muted-foreground">
          {auth.email
            ? `${auth.email} n'est pas un compte administrateur ou agent.`
            : "Ce compte n'est pas autorisé à ouvrir l'administration."}
        </p>
        <div className="mt-6 flex items-center gap-4">
          <SignOutForm className="h-10 rounded-lg bg-action px-4 text-sm font-medium text-action-foreground" />
          <BackLink href="/">Retour au site</BackLink>
        </div>
      </main>
    );
  }

  const pathname = (await headers()).get("x-biram-path") ?? "";
  const area = moduleFromPath(pathname);
  const allowedHrefs = [
    "/admin",
    "/admin/vehicules",
    "/admin/maintenance",
    "/admin/clients",
    "/admin/reservations",
    "/admin/ventes",
    "/admin/paiements",
    "/admin/depenses",
    "/admin/utilisateurs",
    "/admin/parametres",
  ].filter((href) => canOpenAdminPath(auth, href));
  const denied = area === "users" ? auth.role !== "admin" : area != null && !canAccess(auth, area, "view");
  const readOnly = !denied && area != null && area !== "users" && !canAccess(auth, area, "edit");

  return (
    <AdminShell
      fullName={auth.fullName}
      role={staffDutiesLabel(auth.role, auth.access)}
      allowedHrefs={allowedHrefs}
      signOut={
        <SignOutForm className="h-10 rounded-lg border border-border px-3 text-sm font-medium text-primary hover:bg-muted" />
      }
    >
      {denied ? <QueryMessage message="Cette partie n'est pas autorisée pour ce compte." /> : null}
      {readOnly ? (
        <div className="grid gap-4">
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950 ring-1 ring-amber-200">
            Consultation seule. Vous pouvez voir cette partie, pas la modifier.
          </p>
          <div className="[&_form:not([data-browse])]:pointer-events-none [&_form:not([data-browse])]:opacity-60">{children}</div>
        </div>
      ) : null}
      {denied || readOnly ? null : children}
    </AdminShell>
  );
}
