import {
  ACCESS_MODULES,
  type AccessLevel,
  type AccessModule,
  type StaffAccess,
  type UserRole,
} from "@/types/domain";

export const ACCESS_LABELS: Record<AccessModule, string> = {
  dashboard: "Tableau de bord",
  vehicles: "Véhicules",
  maintenance: "Maintenance",
  customers: "Clients",
  reservations: "Réservations",
  sales: "Ventes",
  payments: "Paiements",
  expenses: "Dépenses",
  settings: "Paramètres",
};

export const LEVEL_LABELS: Record<AccessLevel, string> = {
  none: "Aucun accès",
  view: "Visualiser",
  edit: "Modifier",
};

export const FULL_ACCESS: StaffAccess = {
  dashboard: "edit",
  vehicles: "edit",
  maintenance: "edit",
  customers: "edit",
  reservations: "edit",
  sales: "edit",
  payments: "edit",
  expenses: "edit",
  settings: "edit",
};

export const STAFF_FUNCTIONS = ["responsable", "clients", "finance"] as const;
export type StaffFunction = (typeof STAFF_FUNCTIONS)[number];

export const FUNCTION_LABELS: Record<StaffFunction, string> = {
  responsable: "Responsable",
  clients: "Gestion des clients",
  finance: "Gestion financière",
};

export const FUNCTION_SUMMARIES: Record<StaffFunction, string> = {
  responsable: "Voit et modifie tout : tableau de bord, véhicules, clients, réservations, ventes, paiements, dépenses et paramètres.",
  clients: "Modifie les clients, les réservations et les ventes. Consulte le tableau de bord et les véhicules.",
  finance: "Modifie les paiements et les dépenses. Consulte le tableau de bord, les véhicules, les clients, les réservations et les ventes.",
};

const CLIENTS_ACCESS: StaffAccess = {
  dashboard: "view",
  vehicles: "view",
  maintenance: "none",
  customers: "edit",
  reservations: "edit",
  sales: "edit",
  payments: "none",
  expenses: "none",
  settings: "none",
};

const FINANCE_ACCESS: StaffAccess = {
  dashboard: "view",
  vehicles: "view",
  maintenance: "none",
  customers: "view",
  reservations: "view",
  sales: "view",
  payments: "edit",
  expenses: "edit",
  settings: "none",
};

export const FUNCTION_ACCESS: Record<StaffFunction, { role: UserRole; access: StaffAccess }> = {
  responsable: { role: "admin", access: FULL_ACCESS },
  clients: { role: "agent", access: CLIENTS_ACCESS },
  finance: { role: "agent", access: FINANCE_ACCESS },
};

function sameAccess(left: StaffAccess, right: StaffAccess) {
  return ACCESS_MODULES.every((module) => left[module] === right[module]);
}

export function staffFunctionOf(role: UserRole, access: StaffAccess): StaffFunction {
  if (role === "admin" || sameAccess(access, FULL_ACCESS)) {
    return "responsable";
  }

  if (sameAccess(access, FINANCE_ACCESS) || access.payments === "edit" || access.expenses === "edit") {
    return "finance";
  }

  return "clients";
}

export function staffDutiesLabel(role: UserRole, access: StaffAccess) {
  if (role === "admin" || sameAccess(access, FULL_ACCESS)) {
    return FUNCTION_LABELS.responsable;
  }

  if (sameAccess(access, CLIENTS_ACCESS)) {
    return FUNCTION_LABELS.clients;
  }

  if (sameAccess(access, FINANCE_ACCESS)) {
    return FUNCTION_LABELS.finance;
  }

  return "Accès élargi";
}

export function normalizeAccess(value: unknown): StaffAccess {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const access = { ...FULL_ACCESS };

  for (const module of ACCESS_MODULES) {
    const level = source[module];

    if (level === "none" || level === "view" || level === "edit") {
      access[module] = level;
    }
  }

  return access;
}

export function canAccess(
  auth: { role: UserRole; access: StaffAccess },
  module: AccessModule,
  level: "view" | "edit",
) {
  if (auth.role === "admin") {
    return true;
  }

  const granted = auth.access[module];

  if (granted === "edit") {
    return true;
  }

  return level === "view" && granted === "view";
}

export function moduleFromPath(pathname: string): AccessModule | "users" | null {
  if (pathname === "/admin") {
    return "dashboard";
  }

  if (pathname.startsWith("/admin/vehicules")) {
    return "vehicles";
  }

  if (pathname.startsWith("/admin/maintenance")) {
    return "maintenance";
  }

  if (pathname.startsWith("/admin/clients")) {
    return "customers";
  }

  if (pathname.startsWith("/admin/reservations") || pathname.startsWith("/admin/locations")) {
    return "reservations";
  }

  if (pathname.startsWith("/admin/ventes")) {
    return "sales";
  }

  if (pathname.startsWith("/admin/paiements")) {
    return "payments";
  }

  if (pathname.startsWith("/admin/depenses")) {
    return "expenses";
  }

  if (pathname.startsWith("/admin/parametres")) {
    return "settings";
  }

  if (pathname.startsWith("/admin/utilisateurs")) {
    return "users";
  }

  return null;
}

export function canOpenAdminPath(auth: { role: UserRole; access: StaffAccess }, href: string) {
  const area = moduleFromPath(href);

  if (area === "users") {
    return auth.role === "admin";
  }

  if (!area) {
    return true;
  }

  return canAccess(auth, area, "view");
}
