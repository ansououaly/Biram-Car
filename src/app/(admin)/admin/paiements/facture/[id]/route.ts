import { readFile } from "node:fs/promises";
import path from "node:path";

import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { connection } from "next/server";

import { canAccess } from "@/lib/auth/access";
import { getAuthState } from "@/lib/auth/session";
import { getAppSettings, getInvoiceDossier } from "@/lib/admin/queries";
import { buildInvoicePdf, type InvoiceCompany } from "@/lib/admin/invoice-pdf";
import { getEnvSiteConfig } from "@/lib/site";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  await connection();
  const auth = await getAuthState();

  if (auth.status !== "staff" || !canAccess(auth, "payments", "view")) {
    return new Response("Action non autorisée.", { status: 403 });
  }

  const { id } = await context.params;
  const kind = new URL(request.url).searchParams.get("kind");

  if (kind !== "rental" && kind !== "sale") {
    return new Response("Dossier introuvable.", { status: 404 });
  }

  const result = await getInvoiceDossier(kind, id);

  if (!result.ok) {
    const status = result.status === "missing" ? 404 : 503;
    const message = result.status === "missing" ? "Dossier introuvable." : "La facture n'a pas pu être préparée.";
    return new Response(message, { status });
  }

  const company = await companyInfo();
  const number = invoiceNumber(kind, result.dossier.id);
  const bytes = await buildInvoicePdf({
    number,
    issuedOn: format(new Date(), "d MMMM yyyy", { locale: fr }),
    company,
    dossier: result.dossier,
    logo: await readLogo(),
  });
  const filename = invoiceFilename(number, result.dossier.customer);

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

async function readLogo() {
  try {
    return await readFile(path.join(process.cwd(), "public", "logo-biram-car.jpg"));
  } catch {
    return undefined;
  }
}

async function companyInfo(): Promise<InvoiceCompany> {
  const fallback = getEnvSiteConfig();
  const settings = await getAppSettings();
  const stored = settings.ok ? settings.settings : null;

  return {
    name: clean(stored?.company_name) ?? fallback.name,
    phone: clean(stored?.phone) ?? fallback.phone,
    email: clean(stored?.email) ?? fallback.email,
    address: clean(stored?.address) ?? fallback.address,
    whatsapp: clean(stored?.whatsapp) ?? fallback.whatsappNumber,
  };
}

function invoiceNumber(kind: "rental" | "sale", id: string) {
  const compact = id.replace(/-/g, "").slice(0, 8).toUpperCase();
  return kind === "rental" ? `FAC-L-${compact}` : `FAC-V-${compact}`;
}

function invoiceFilename(number: string, customer: string) {
  const slug = customer
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `facture-${number.toLowerCase()}-${slug || "client"}.pdf`;
}

function clean(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}
