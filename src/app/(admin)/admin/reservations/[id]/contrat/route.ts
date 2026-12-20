import { connection } from "next/server";

import { canAccess } from "@/lib/auth/access";
import { getAuthState } from "@/lib/auth/session";
import { getRentalContractDossier } from "@/lib/admin/queries";
import { buildRentalContractPdf } from "@/lib/contracts/rental-pdf";
import { getEnvSiteConfig, getPublicSiteConfig } from "@/lib/site";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  await connection();
  const auth = await getAuthState();

  if (auth.status !== "staff" || !canAccess(auth, "reservations", "view")) {
    return new Response("Action non autorisée.", { status: 403 });
  }

  const { id } = await context.params;
  const result = await getRentalContractDossier(id);

  if (!result.ok) {
    const response = {
      missing: ["Réservation introuvable.", 404],
      unaccepted: ["Aucun contrat accepté pour cette réservation.", 404],
      not_ready: ["Le script du contrat n'est pas encore appliqué dans Supabase.", 503],
      unavailable: ["Le contrat n'a pas pu être préparé.", 503],
    } as const;
    const [message, status] = response[result.status];
    return new Response(message, { status });
  }

  const site = await getPublicSiteConfig().catch(() => getEnvSiteConfig());
  const bytes = await buildRentalContractPdf({
    company: {
      name: site.name,
      phone: site.phone,
      email: site.email,
      address: site.address,
    },
    reservation: result.dossier,
  });
  const filename = contractFilename(result.dossier.customer);

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function contractFilename(customer: string) {
  const slug = customer
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  return `contrat-location-${slug || "client"}.pdf`;
}
