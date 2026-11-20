"use client";

import { useActionState, useState, type FormEvent } from "react";

import {
  sendVehicleRequest,
  type VehicleRequestState,
} from "@/app/(public)/vehicules/request-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatPrice } from "@/lib/format";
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
  const showChoice = offerType === "both";

  function prepareReview(event: FormEvent<HTMLFormElement>) {
    if (intent !== "rental" || reviewing) {
      return;
    }

    event.preventDefault();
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
      {showChoice && !reviewing ? (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Demande</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="intent"
                value="rental"
                checked={intent === "rental"}
                onChange={() => {
                  setIntent("rental");
                  setReviewing(false);
                }}
              />
              Location
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="intent"
                value="sale"
                checked={intent === "sale"}
                onChange={() => {
                  setIntent("sale");
                  setReviewing(false);
                }}
              />
              Achat
            </label>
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
          <Button type="submit" variant="action" disabled={pending}>
            {pending ? "Envoi…" : "Envoyer ma demande"}
          </Button>
        </div>
      ) : (
        <Button type="submit" variant="action" disabled={pending} className="w-full sm:w-fit">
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
