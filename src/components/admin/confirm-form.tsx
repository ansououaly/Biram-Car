"use client";

import { useFormStatus } from "react-dom";

export function ConfirmForm({
  action,
  message,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      className="flex flex-wrap items-center gap-3"
      onSubmit={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </form>
  );
}

export function PendingButton({
  idle,
  pendingLabel = "Enregistrement…",
  tone = "neutral",
}: {
  idle: string;
  pendingLabel?: string;
  tone?: "neutral" | "danger";
}) {
  const { pending } = useFormStatus();
  const className =
    tone === "danger"
      ? "h-10 rounded-lg bg-destructive/10 px-4 text-sm font-medium text-destructive hover:bg-destructive/20 disabled:opacity-50"
      : "h-8 rounded-lg border border-border px-2 text-xs font-medium text-primary hover:bg-muted disabled:opacity-50";

  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : idle}
    </button>
  );
}
