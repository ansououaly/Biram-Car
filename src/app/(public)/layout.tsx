import { Suspense } from "react";

import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsappButton } from "@/components/layout/whatsapp-button";
import { getPublicSiteConfig } from "@/lib/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
      >
        Aller au contenu
      </a>
      <Suspense fallback={<HeaderFallback />}>
        <PublicFrame>{children}</PublicFrame>
      </Suspense>
    </>
  );
}

async function PublicFrame({ children }: { children: React.ReactNode }) {
  const site = await getPublicSiteConfig();

  return (
    <>
      <SiteHeader />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <SiteFooter site={site} />
      <WhatsappButton href={site.whatsappHref} />
    </>
  );
}

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90">
      <div className="mx-auto flex h-24 max-w-6xl items-center px-4">
        <BrandLogo href="/" size="header" />
      </div>
    </header>
  );
}
