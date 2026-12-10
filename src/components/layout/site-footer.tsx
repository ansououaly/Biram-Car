import Link from "next/link";

import { BrandLogo } from "@/components/layout/brand-logo";
import type { PublicSiteConfig } from "@/lib/site";

const links = [
  { href: "/location", label: "Location" },
  { href: "/vente", label: "Vente" },
  { href: "/vehicules", label: "Catalogue" },
  { href: "/contact", label: "Contact" },
];

export function SiteFooter({ site }: { site: PublicSiteConfig }) {
  return (
    <footer className="mt-20 border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <BrandLogo href="/" size="panel" />
          <p className="mt-4 max-w-xs text-sm text-primary-foreground/75">
            Véhicules à la location et à la vente. Les demandes sont confirmées par l’équipe.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide uppercase">Navigation</p>
          <ul className="mt-3 grid gap-2 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-primary-foreground/80 hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/admin" className="text-primary-foreground/80 hover:text-white">
                Espace équipe
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide uppercase">Contact</p>
          <ul className="mt-3 grid gap-2 text-sm text-primary-foreground/80">
            {site.phone ? <li>{site.phone}</li> : null}
            {site.email ? (
              <li>
                <a className="hover:text-white" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
              </li>
            ) : null}
            {site.address ? <li>{site.address}</li> : null}
            {site.whatsappHref ? (
              <li>
                <a className="hover:text-white" href={site.whatsappHref} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              </li>
            ) : null}
            {!site.phone && !site.email && !site.address && !site.whatsappHref ? (
              <li>
                <Link href="/contact" className="hover:text-white">
                  Écrire via le formulaire
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </footer>
  );
}
