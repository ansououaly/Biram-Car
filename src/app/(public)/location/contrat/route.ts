import { connection } from "next/server";

import { buildRentalContractPdf } from "@/lib/contracts/rental-pdf";
import { getEnvSiteConfig, getPublicSiteConfig } from "@/lib/site";

export async function GET() {
  await connection();
  const site = await getPublicSiteConfig().catch(() => getEnvSiteConfig());
  const bytes = await buildRentalContractPdf({
    company: {
      name: site.name,
      phone: site.phone,
      email: site.email,
      address: site.address,
    },
  });

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="contrat-location-biram-car.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
