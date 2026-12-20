"use client";

import { FileDown } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { RENTAL_CONTRACT_ARTICLES, RENTAL_CONTRACT_VERSION } from "@/lib/contracts/rental";

export function RentalContractDialog({
  open,
  vehicleName,
  onOpenChange,
}: {
  open: boolean;
  vehicleName: string;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="flex max-h-[min(88vh,760px)] w-[min(100%-1.5rem,44rem)] flex-col gap-0 overflow-hidden bg-white p-0 sm:max-w-3xl"
      >
        <div className="bg-[#0b1f3a] px-5 py-4 pr-12 text-white">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#e86a17] uppercase">Biram Car</p>
          <DialogTitle className="mt-1 text-xl text-white">Contrat de location</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-white/75">
            {vehicleName} · version {RENTAL_CONTRACT_VERSION}
          </DialogDescription>
        </div>
        <div className="overflow-y-auto px-5 py-4">
          <p className="text-sm leading-6 text-[#0b1f3a]">
            Location sans chauffeur. Le conducteur doit avoir au moins 21 ans et un permis obtenu depuis au moins 12 mois. La caution dépend du véhicule.
          </p>
          <div className="mt-4 grid gap-4">
            {RENTAL_CONTRACT_ARTICLES.map((article) => (
              <section key={article.title}>
                <h3 className="text-sm font-semibold text-[#0b1f3a]">{article.title}</h3>
                {article.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="mt-1 text-sm leading-6 text-foreground">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-border bg-white px-5 py-4 sm:flex-row sm:justify-end">
          <a
            href="/location/contrat"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#e86a17] px-4 text-sm font-semibold text-white"
          >
            <FileDown className="size-4" />
            Télécharger le PDF
          </a>
          <DialogClose className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#0b1f3a] px-4 text-sm font-semibold text-[#0b1f3a]">
            Fermer
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
