"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { initialAdminFormState, type AdminFormState } from "@/lib/validators/admin";

export function FormShell({
  action,
  submitLabel,
  children,
}: {
  action: (state: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialAdminFormState);
  const details = state.fieldErrors ? Object.entries(state.fieldErrors) : [];

  return (
    <form
      action={formAction}
      encType="multipart/form-data"
      className="grid gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:p-6"
    >
      {children}
      {state.message ? (
        <p role="status" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      {details.length > 0 ? (
        <ul className="grid gap-1 text-sm text-destructive">
          {details.map(([field, message]) => (
            <li key={field}>{message}</li>
          ))}
        </ul>
      ) : null}
      <Button type="submit" variant="action" disabled={pending} className="w-fit">
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
