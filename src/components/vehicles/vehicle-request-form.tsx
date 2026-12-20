"use client";

import { useActionState, useState, type FormEvent } from "react";
import { CalendarRange, FileText, ShoppingBag } from "lucide-react";

import {
  sendVehicleRequest,
  type VehicleRequestState,
} from "@/app/(public)/vehicules/request-action";
import { RentalContractDialog } from "@/components/vehicles/rental-contract-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RENTAL_CONTRACT_VERSION } from "@/lib/contracts/rental";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OfferType } from "@/types/domain";

const initialState: VehicleRequestState = { status: "idle" };

export function VehicleRequestForm({
  vehicleId,
  offerType,
  vehicleName,
  dailyPrice,
}: {
  vehicleId: string;
  offerType: OfferType;
  vehicleName: string;
  dailyPrice: number | null;
}) {
  const [state, action, pending] = useActionState(sendVehicleRequest, initialState);
  const [intent, setIntent] = useState<"rental" | "sale">(offerType === "sale" ? "sale" : "rental");
  const [draft, setDraft] = useState<RentalDraft | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [contractOpen, setContractOpen] = useState(false);
  const [contractAccepted, setContractAccepted] = useState(false);
  const showChoice = offerType === "both";
  const rentalBlocked = intent === "rental" && !contractAccepted;

  function prepareReview(event: FormEvent<HTMLFormElement>) {
    if (intent !== "rental" || reviewing) {
      return;
    }

    event.preventDefault();

    if (!contractAccepted) {
      setLocalError("Acceptez le contrat de location avant d'envoyer la demande.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const nextDraft = {
      startDate: String(data.get("startDate") ?? ""),
      endDate: String(data.get("endDate") ?? ""),
      fullName: String(data.get("fullName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
    };
    const problem = rentalProblem(nextDraft);

    if (problem) {
      setLocalError(problem);
      return;
    }

    setLocalError(null);
    setDraft(nextDraft);
    setReviewing(true);
  }

  return (
    <form action={action} className="grid gap-4" onSubmit={prepareReview}>
      <input type="hidden" name="vehicleId" value={vehicleId} />
      {intent === "rental" && contractAccepted ? (
        <>
          <input type="hidden" name="contractAccepted" value="yes" />
          <input type="hidden" name="contractVersion" value={RENTAL_CONTRACT_VERSION} />
        </>
      ) : null}
      {showChoice && !reviewing ? (
        <fieldset className="grid gap-3">
          <legend className="text-sm font-medium text-foreground">Votre demande</legend>
          <div className="grid grid-cols-2 gap-3">
            <OfferChoice
              label="Location"
              value="rental"
              selected={intent === "rental"}
              onSelect={() => {
                setIntent("rental");
                setReviewing(false);
              }}
            />
            <OfferChoice
              label="Vente"
              value="sale"
              selected={intent === "sale"}
              onSelect={() => {
                setIntent("sale");
                setReviewing(false);
                setContractOpen(false);
              }}
            />
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="intent" value={reviewing ? "rental" : offerType === "sale" ? "sale" : intent} />
      )}
      {intent === "rental" && !reviewing ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="startDate">Date de départ</Label>
            <Input id="startDate" name="startDate" type="date" required defaultValue={draft?.startDate} />
            {state.fieldErrors?.startDate ? <p className="text-sm text-destructive">{state.fieldErrors.startDate}</p> : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="endDate">Date de retour</Label>
            <Input id="endDate" name="endDate" type="date" required defaultValue={draft?.endDate} />
            {state.fieldErrors?.endDate ? <p className="text-sm text-destructive">{state.fieldErrors.endDate}</p> : null}
          </div>
        </div>
      ) : null}
      {reviewing && draft ? (
        <div className="grid gap-2 rounded-xl bg-muted p-4 text-sm">
          <h3 className="font-heading text-lg text-primary">Récapitulatif</h3>
          <p>{vehicleName}</p>
          <p>Du {formatDate(draft.startDate)} au {formatDate(draft.endDate)}</p>
          {dailyPrice != null ? <p>{`${formatPrice(dailyPrice)} / jour, vérifié à l'envoi`}</p> : null}
          <p>{draft.fullName}</p>
          <p>{draft.email}</p>
          <p>{draft.phone}</p>
          <p>{draft.message || "Aucun message."}</p>
          <input type="hidden" name="startDate" value={draft.startDate} />
          <input type="hidden" name="endDate" value={draft.endDate} />
          <input type="hidden" name="fullName" value={draft.fullName} />
          <input type="hidden" name="email" value={draft.email} />
          <input type="hidden" name="phone" value={draft.phone} />
          <input type="hidden" name="message" value={draft.message} />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom" name="fullName" autoComplete="name" error={state.fieldErrors?.fullName} defaultValue={draft?.fullName} />
            <Field label="E-mail" name="email" type="email" autoComplete="email" error={state.fieldErrors?.email} defaultValue={draft?.email} />
          </div>
          <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" error={state.fieldErrors?.phone} defaultValue={draft?.phone} />
          <div className="grid gap-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" name="message" defaultValue={draft?.message} />
            {state.fieldErrors?.message ? <p className="text-sm text-destructive">{state.fieldErrors.message}</p> : null}
          </div>
        </>
      )}
      {intent === "rental" ? (
        <section className="grid gap-3 rounded-2xl border border-[#0b1f3a]/10 bg-white p-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0b1f3a]">Conditions de location</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Location sans chauffeur. Le conducteur doit avoir au moins 21 ans et un permis obtenu depuis 12 mois. La caution dépend du véhicule.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#0b1f3a] px-4 text-sm font-semibold text-white sm:w-fit"
            onClick={() => setContractOpen(true)}
          >
            <FileText className="size-4 text-[#e86a17]" />
            Consulter le contrat de location
          </button>
          <label className="flex items-start gap-3 text-sm leading-6 text-foreground">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[#e86a17]"
              checked={contractAccepted}
              onChange={(event) => {
                setContractAccepted(event.target.checked);
                setLocalError(null);
              }}
            />
            <span>J&apos;ai lu et j&apos;accepte les conditions du contrat de location</span>
          </label>
          {state.fieldErrors?.contractAccepted ? (
            <p className="text-sm text-destructive">{state.fieldErrors.contractAccepted}</p>
          ) : null}
        </section>
      ) : null}
      <RentalContractDialog open={contractOpen} vehicleName={vehicleName} onOpenChange={setContractOpen} />
      {localError ? <p className="text-sm text-destructive">{localError}</p> : null}
      {state.message ? (
        <p role="status" className={state.status === "success" ? "text-sm text-primary" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
      {reviewing ? (
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={() => setReviewing(false)}>
            Modifier
          </Button>
          <Button type="submit" variant="action" disabled={pending || rentalBlocked}>
            {pending ? "Envoi…" : "Envoyer ma demande"}
          </Button>
        </div>
      ) : (
        <Button
          type="submit"
          variant="action"
          disabled={pending || rentalBlocked}
          className={cn(
            "h-12 w-full rounded-2xl text-base font-semibold shadow-md",
            intent === "rental" && "bg-emerald-700 hover:bg-emerald-800 focus-visible:ring-emerald-700/40",
          )}
        >
          {pending ? "Envoi…" : intent === "rental" ? "Vérifier ma demande" : "Demander l'achat"}
        </Button>
      )}
    </form>
  );
}

type RentalDraft = {
  startDate: string;
  endDate: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
};

function OfferChoice({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: "rental" | "sale";
  selected: boolean;
  onSelect: () => void;
}) {
  const rental = value === "rental";
  const Icon = rental ? CalendarRange : ShoppingBag;

  return (
    <label
      className={cn(
        "flex h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border text-sm font-semibold transition-all focus-within:ring-3",
        rental
          ? selected
            ? "border-emerald-700 bg-emerald-700 text-white shadow-[0_12px_24px_-12px_rgba(4,120,87,0.85)] focus-within:ring-emerald-700/30"
            : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-500 focus-within:ring-emerald-700/20"
          : selected
            ? "border-[#e86a17] bg-[#e86a17] text-white shadow-[0_12px_24px_-12px_rgba(232,106,23,0.85)] focus-within:ring-[#e86a17]/30"
            : "border-orange-200 bg-orange-50 text-orange-800 hover:border-[#e86a17] focus-within:ring-[#e86a17]/20",
      )}
    >
      <input
        type="radio"
        name="intent"
        value={value}
        checked={selected}
        className="sr-only"
        onChange={onSelect}
      />
      <Icon className="size-4" />
      {label}
    </label>
  );
}

function rentalProblem(draft: RentalDraft) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.startDate)) {
    return "Indiquez une date de départ.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.endDate)) {
    return "Indiquez une date de retour.";
  }

  if (draft.endDate < draft.startDate) {
    return "Le retour doit être le jour du départ ou après.";
  }

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  if (draft.startDate < today) {
    return "La date de départ ne peut pas être passée.";
  }

  if (draft.fullName.length < 2) {
    return "Indiquez votre nom.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
    return "Indiquez une adresse e-mail valide.";
  }

  if (draft.phone.length < 6) {
    return "Indiquez un téléphone.";
  }

  return null;
}

function Field({
  label,
  name,
  error,
  type = "text",
  autoComplete,
  defaultValue,
}: {
  label: string;
  name: string;
  error?: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} autoComplete={autoComplete} required defaultValue={defaultValue} aria-invalid={error ? true : undefined} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
