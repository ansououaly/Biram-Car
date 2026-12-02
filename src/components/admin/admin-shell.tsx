"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarCheck,
  Car,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
  ShoppingBag,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";

const sections = [
  {
    label: "Dashboard",
    links: [
      {
        href: "/admin",
        label: "Tableau de bord",
        icon: LayoutDashboard,
        iconClass: "text-indigo-600",
        activeClass: "bg-indigo-50 text-indigo-800",
      },
    ],
  },
  {
    label: "Gestion des véhicules",
    links: [
      {
        href: "/admin/vehicules",
        label: "Véhicules",
        icon: Car,
        iconClass: "text-sky-600",
        activeClass: "bg-sky-50 text-sky-800",
      },
      {
        href: "/admin/maintenance",
        label: "Maintenance",
        icon: Wrench,
        iconClass: "text-amber-600",
        activeClass: "bg-amber-50 text-amber-800",
      },
    ],
  },
  {
    label: "Gestion des clients",
    links: [
      {
        href: "/admin/clients",
        label: "Clients",
        icon: Users,
        iconClass: "text-violet-600",
        activeClass: "bg-violet-50 text-violet-800",
      },
      {
        href: "/admin/reservations",
        label: "Réservations",
        icon: CalendarCheck,
        iconClass: "text-emerald-600",
        activeClass: "bg-emerald-50 text-emerald-800",
      },
      {
        href: "/admin/ventes",
        label: "Ventes",
        icon: ShoppingBag,
        iconClass: "text-orange-600",
        activeClass: "bg-orange-50 text-orange-800",
      },
    ],
  },
  {
    label: "Gestion financière",
    links: [
      {
        href: "/admin/paiements",
        label: "Paiements",
        icon: Wallet,
        iconClass: "text-green-600",
        activeClass: "bg-green-50 text-green-800",
      },
      {
        href: "/admin/depenses",
        label: "Dépenses",
        icon: Receipt,
        iconClass: "text-rose-600",
        activeClass: "bg-rose-50 text-rose-800",
      },
    ],
  },
  {
    label: "Administration",
    links: [
      {
        href: "/admin/utilisateurs",
        label: "Utilisateurs",
        icon: UserCog,
        iconClass: "text-cyan-600",
        activeClass: "bg-cyan-50 text-cyan-800",
      },
      {
        href: "/admin/parametres",
        label: "Paramètres",
        icon: Settings,
        iconClass: "text-slate-600",
        activeClass: "bg-slate-100 text-slate-800",
      },
    ],
  },
] as const;

export function AdminShell({
  fullName,
  role,
  allowedHrefs,
  signOut,
  children,
}: {
  fullName: string;
  role: string;
  allowedHrefs: readonly string[];
  signOut: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-full flex-1 bg-background">
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-foreground/40 md:hidden"
          aria-label="Fermer le menu"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/admin" className="font-heading text-lg tracking-tight text-foreground" onClick={() => setOpen(false)}>
            Biram <span className="text-sky-700">Car</span>
          </Link>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-muted md:hidden"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-2" aria-label="Administration">
          {sections.map((section) => {
            const links = section.links.filter((link) => allowedHrefs.includes(link.href));

            if (links.length === 0) {
              return null;
            }

            return (
            <div key={section.label} className="pb-2">
              <p className="px-3 pt-4 pb-1 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                {section.label}
              </p>
              {links.map((link) => {
                const active = isActive(pathname, link.href);
                const Icon = link.icon;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium text-sidebar-foreground/75 hover:bg-muted",
                      active && link.activeClass,
                    )}
                  >
                    <span className="grid size-8 place-items-center rounded-xl bg-background">
                      <Icon className={cn("size-4", link.iconClass)} />
                    </span>
                    {link.label}
                  </Link>
                );
              })}
            </div>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border px-5 py-4">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Voir le site
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col md:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/80 bg-background/80 px-4 backdrop-blur-md md:px-8">
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-border md:hidden"
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <p className="min-w-0 flex-1 truncate text-sm">
            <span className="font-medium text-foreground">{fullName}</span>
            <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground ring-1 ring-border">{role}</span>
          </p>
          {signOut}
        </header>
        <div className="flex-1 px-4 py-8 md:px-8">{children}</div>
      </div>
    </div>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === "/admin";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
