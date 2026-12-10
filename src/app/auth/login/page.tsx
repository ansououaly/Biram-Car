import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/app/auth/login/login-form";
import { BrandLogo } from "@/components/layout/brand-logo";
import { safeNextPath } from "@/lib/auth/paths";
import { getAuthState } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connexion à l'espace d'administration Biram Car.",
};

type LoginSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <main className="grid flex-1 place-items-center bg-background px-4 py-16">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement…</p>}>
        <LoginScreen searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginScreen({ searchParams }: { searchParams: LoginSearchParams }) {
  const params = await searchParams;
  const nextPath = safeNextPath(firstParam(params.next));
  const auth = await getAuthState();

  if (auth.status === "staff") {
    redirect(nextPath);
  }

  const notice = loginNotice(firstParam(params.error), auth.status);

  return (
    <section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-[0_12px_40px_rgba(11,31,58,0.08)] sm:p-8">
      <BrandLogo href="/" size="panel" className="mb-6" />
      <p className="text-sm font-medium text-action">Espace équipe</p>
      <h1 className="mt-2 text-3xl text-primary">Connexion</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Réservé aux comptes administrateur et agent. Aucune inscription publique.
      </p>
      <div className="mt-8">
        <LoginForm nextPath={nextPath} notice={notice} />
      </div>
      <p className="mt-6 text-sm">
        <Link href="/" className="text-primary underline-offset-4 hover:underline">
          Retour au site
        </Link>
      </p>
    </section>
  );
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function loginNotice(
  error: string | undefined,
  status: "unconfigured" | "anonymous" | "forbidden" | "unavailable",
) {
  if (status === "unconfigured") {
    return "La connexion n'est pas encore activée. Renseignez la configuration Supabase.";
  }

  if (status === "unavailable") {
    return "Le profil n'a pas pu être vérifié. Appliquez le schéma Supabase, puis réessayez.";
  }

  if (status === "forbidden") {
    return "Ce compte n'a pas accès à l'administration.";
  }

  if (error === "callback") {
    return "La connexion n'a pas pu être finalisée. Réessayez.";
  }

  return undefined;
}
