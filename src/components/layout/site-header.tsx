"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import type { PublicSiteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/location", label: "Location" },
  { href: "/vente", label: "Vente" },
  { href: "/vehicules", label: "Catalogue" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ site }: { site: PublicSiteConfig }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-heading text-lg tracking-tight text-primary">
          {site.name}
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigation principale">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-primary",
                isActive(pathname, link.href) && "bg-primary text-primary-foreground",
              )}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden md:block">
          <Link href="/contact" className={buttonVariants({ variant: "action" })}>
            Nous écrire
          </Link>
        </div>
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-lg text-primary md:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open ? (
        <nav
          id="menu-mobile"
          className="border-t border-border bg-card px-4 py-4 md:hidden"
          aria-label="Navigation mobile"
        >
          <ul className="grid gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-lg px-3 py-3 text-sm font-medium text-primary hover:bg-muted"
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Link
                href="/contact"
                className={buttonVariants({ variant: "action", className: "w-full" })}
                onClick={() => setOpen(false)}
              >
                Nous écrire
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
