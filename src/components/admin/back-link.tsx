import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-colors hover:bg-muted"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}
