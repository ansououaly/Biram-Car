"use client";

import { useActionState, useState } from "react";

import {
  sendVehicleRequest,
  type VehicleRequestState,
} from "@/app/(public)/vehicules/request-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { OfferType } from "@/types/domain";

const initialState: VehicleRequestState = { status: "idle" };

export function VehicleRequestForm({
  vehicleId,
  offerType,
}: {
  vehicleId: string;
  offerType: OfferType;
}) {
  const [state, action, pending] = useActionState(sendVehicleRequest, initialState);
  const [intent, setIntent] = useState<"rental" | "sale">(
    offerType === "sale" ? "sale" : "rental",
  );
  const showChoice = offerType === "both";

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="vehicleId" value={vehicleId} />
      {showChoice ? (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Demande</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="intent"
                value="rental"
                checked={intent === "rental"}
                onChange={() => setIntent("rental")}
              />
              Location
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="intent"
                value="sale"
                checked={intent === "sale"}
                onChange={() => setIntent("sale")}
              />
              Achat
            </label>
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="intent" value={offerType === "sale" ? "sale" : "rental"} />
      )}
      {intent === "rental" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="startDate">Date de départ</Label>
            <Input id="startDate" name="startDate" type="date" required />
            {state.fieldErrors?.startDate ? (
              <p className="text-sm text-destructive">{state.fieldErrors.startDate}</p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="endDate">Date de retour</Label>
            <Input id="endDate" name="endDate" type="date" required />
            {state.fieldErrors?.endDate ? (
              <p className="text-sm text-destructive">{state.fieldErrors.endDate}</p>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom" name="fullName" autoComplete="name" error={state.fieldErrors?.fullName} />
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          error={state.fieldErrors?.email}
        />
      </div>
      <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" error={state.fieldErrors?.phone} />
      <div className="grid gap-2">
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" />
        {state.fieldErrors?.message ? (
          <p className="text-sm text-destructive">{state.fieldErrors.message}</p>
        ) : null}
      </div>
      {state.message ? (
        <p
          role="status"
          className={state.status === "success" ? "text-sm text-primary" : "text-sm text-destructive"}
        >
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="action" disabled={pending} className="w-full sm:w-fit">
        {pending ? "Envoi…" : intent === "rental" ? "Demander la location" : "Demander l'achat"}
      </Button>
    </form>
  );
}

function Field({
  label,
  name,
  error,
  type = "text",
  autoComplete,
}: {
  label: string;
  name: string;
  error?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} autoComplete={autoComplete} required aria-invalid={error ? true : undefined} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
