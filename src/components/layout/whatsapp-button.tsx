import { MessageCircle } from "lucide-react";

export function WhatsappButton({ href }: { href: string | null }) {
  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="fixed right-4 bottom-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-action px-4 text-sm font-semibold text-action-foreground shadow-lg transition-colors hover:bg-action/90"
    >
      <MessageCircle className="size-5" />
      WhatsApp
    </a>
  );
}
