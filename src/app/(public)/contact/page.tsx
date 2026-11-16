import type { Metadata } from "next";

import { ContactForm } from "@/components/forms/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Écrire à l’équipe Biram Car.",
};

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl text-primary">Contact</h1>
      <p className="mt-3 text-muted-foreground">
        Décrivez votre demande. Elle est enregistrée lorsque Supabase est configuré.
      </p>
      <div className="mt-8 rounded-2xl bg-card p-6 ring-1 ring-foreground/10">
        <ContactForm />
      </div>
    </section>
  );
}
