import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { SignOutForm } from "@/components/auth/sign-out-form";
import { getAuthState, roleLabel } from "@/lib/auth/session";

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
        <h1 className="text-3xl text-primary">Administration</h1>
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
        <h1 className="text-3xl text-primary">Administration</h1>
        <p className="mt-3 text-muted-foreground">
          La connexion en ligne est inactive. Renseignez la configuration Supabase.
        </p>
        <Link href="/" className="mt-6 text-sm text-primary underline-offset-4 hover:underline">
          Retour au site
        </Link>
      </main>
    );
  }

  if (auth.status === "forbidden") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16">
        <h1 className="text-3xl text-primary">Accès refusé</h1>
        <p className="mt-3 text-muted-foreground">
          {auth.email
            ? `${auth.email} n'est pas un compte administrateur ou agent.`
            : "Ce compte n'est pas autorisé à ouvrir l'administration."}
        </p>
        <div className="mt-6 flex items-center gap-4">
          <SignOutForm className="h-10 rounded-lg bg-action px-4 text-sm font-medium text-action-foreground" />
          <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
            Retour au site
          </Link>
        </div>
      </main>
    );
  }

  return (
    <AdminShell
      fullName={auth.fullName}
      role={roleLabel(auth.role)}
      signOut={
        <SignOutForm className="h-10 rounded-lg border border-border px-3 text-sm font-medium text-primary hover:bg-muted" />
      }
    >
      {children}
    </AdminShell>
  );
}
