import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, CalendarCheck, MessagesSquare, ShieldCheck } from "lucide-react";

import { ContactForm } from "@/components/forms/contact-form";
import { BrandLogo } from "@/components/layout/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { VehicleResults } from "@/components/vehicles/vehicle-results";
import { VehicleSearchForm } from "@/components/vehicles/vehicle-search-form";
import { VehicleGridSkeleton } from "@/components/vehicles/vehicle-card";
import { getPublicSiteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
        <Image
          src="/hero-car.jpg"
          alt="Coupé gris métallisé vu de trois-quarts avant."
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_60%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/85 to-primary/25" />
        <div className="relative mx-auto flex min-h-[34rem] max-w-6xl flex-col justify-end gap-8 px-4 py-16 md:py-20">
          <div className="max-w-xl">
            <BrandLogo href="/" size="hero" />
            <p className="mt-6 text-sm font-medium tracking-wide text-primary-foreground/80 uppercase">
              Location et vente
            </p>
            <h1 className="mt-3 text-4xl text-white sm:text-5xl">
              Trouvez le véhicule adapté à votre trajet ou à votre achat.
            </h1>
            <p className="mt-4 text-base text-primary-foreground/80 sm:text-lg">
              Consultez les modèles publiés, comparez les offres, puis envoyez une demande.
              La confirmation est faite par l’équipe.
            </p>
          </div>
          <div className="rounded-3xl bg-card p-4 text-card-foreground shadow-xl sm:p-6">
            <VehicleSearchForm action="/vehicules" />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-2">
        <CategoryCard
          href="/location"
          kicker="À la journée"
          title="Location"
          text="Des véhicules proposés à la location, avec un prix par jour lorsqu’il est renseigné."
        />
        <CategoryCard
          href="/vente"
          kicker="Prix affiché"
          title="Vente"
          text="Des véhicules proposés à l’achat, avec leurs caractéristiques et leur prix de vente."
        />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl text-primary">Véhicules disponibles</h2>
            <p className="mt-2 text-muted-foreground">
              Les derniers véhicules publiés dans le catalogue.
            </p>
          </div>
          <Link href="/vehicules" className={cn(buttonVariants({ variant: "outline" }), "hidden sm:inline-flex")}>
            Tout le catalogue
          </Link>
        </div>
        <Suspense fallback={<VehicleGridSkeleton />}>
          <VehicleResults
            filters={{ limit: 6 }}
            emptyReady="Aucun véhicule publié pour le moment."
          />
        </Suspense>
      </section>

      <section className="bg-card py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl text-primary">Services</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {advantages.map((item) => (
              <article key={item.title} className="rounded-3xl bg-background p-5 ring-1 ring-foreground/10">
                <item.icon className="size-6 text-action" />
                <h3 className="mt-4 text-lg text-primary">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <Suspense fallback={<CompanyFallback />}>
          <CompanyIntro />
        </Suspense>
        <div id="contact" className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
          <h2 className="text-2xl text-primary">Contact</h2>
          <p className="mt-2 mb-6 text-sm text-muted-foreground">
            Écrivez à l’équipe. Le message est enregistré lorsque Supabase est configuré.
          </p>
          <ContactForm />
        </div>
      </section>
    </>
  );
}

const advantages = [
  {
    title: "Deux offres",
    text: "Chaque véhicule peut être proposé à la location, à la vente, ou aux deux.",
    icon: CalendarCheck,
  },
  {
    title: "Demande suivie",
    text: "La réservation n’est pas confirmée automatiquement. L’équipe valide la demande.",
    icon: BadgeCheck,
  },
  {
    title: "Prix lisibles",
    text: "Le prix à la journée et le prix de vente s’affichent lorsqu’ils sont renseignés.",
    icon: ShieldCheck,
  },
  {
    title: "Échange direct",
    text: "Le formulaire de contact transmet votre message à l’équipe.",
    icon: MessagesSquare,
  },
];

function CategoryCard({
  href,
  kicker,
  title,
  text,
}: {
  href: string;
  kicker: string;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-3xl bg-card p-8 ring-1 ring-foreground/10 transition-shadow hover:shadow-md"
    >
      <p className="text-sm font-medium tracking-wide text-action uppercase">{kicker}</p>
      <h2 className="mt-2 text-3xl text-primary">{title}</h2>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <span className="mt-6 inline-flex text-sm font-semibold text-primary group-hover:text-action">
        Voir les véhicules
      </span>
    </Link>
  );
}

async function CompanyIntro() {
  const site = await getPublicSiteConfig();
  const contacts = [site.phone, site.email, site.address].filter((value): value is string => Boolean(value));

  return (
    <div>
      <h2 className="text-3xl text-primary">L’entreprise</h2>
      <p className="mt-4 text-muted-foreground">
        {site.about ??
          `${site.name} présente des véhicules disponibles à la location et à la vente. Vous choisissez un modèle, lisez ses caractéristiques, puis transmettez une demande. Un administrateur confirme la location ou suit la vente.`}
      </p>
      <p className="mt-4 text-muted-foreground">
        Les prix, la disponibilité et les photos sont ceux du catalogue publié.
      </p>
      {contacts.length > 0 ? (
        <ul className="mt-4 grid gap-1 text-sm text-foreground">
          {contacts.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function CompanyFallback() {
  return (
    <div>
      <h2 className="text-3xl text-primary">L’entreprise</h2>
      <p className="mt-4 text-sm text-muted-foreground">Chargement de la fiche entreprise…</p>
    </div>
  );
}
