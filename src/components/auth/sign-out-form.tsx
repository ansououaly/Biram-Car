import { signOut } from "@/lib/auth/actions";

export function SignOutForm({
  label = "Se déconnecter",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <form action={signOut}>
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
