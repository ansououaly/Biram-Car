"use client";

import { useActionState } from "react";

import { sendContactMessage, type ContactFormState } from "@/app/(public)/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: ContactFormState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, initialState);

  return (
    <form action={action} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nom"
          name="fullName"
          autoComplete="name"
          error={state.fieldErrors?.fullName}
          required
        />
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          error={state.fieldErrors?.email}
          required
        />
      </div>
      <Field
        label="Téléphone"
        name="phone"
        type="tel"
        autoComplete="tel"
        error={state.fieldErrors?.phone}
      />
      <Field
        label="Sujet"
        name="subject"
        error={state.fieldErrors?.subject}
        required
      />
      <div className="grid gap-2">
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" required />
        {state.fieldErrors?.message ? (
          <p className="text-sm text-destructive">{state.fieldErrors.message}</p>
        ) : null}
      </div>
      {state.message ? (
        <p
          role="status"
          className={
            state.status === "success" ? "text-sm text-primary" : "text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="action" disabled={pending} className="w-full sm:w-fit">
        {pending ? "Envoi…" : "Envoyer le message"}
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
  required = false,
}: {
  label: string;
  name: string;
  error?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={error ? true : undefined}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
