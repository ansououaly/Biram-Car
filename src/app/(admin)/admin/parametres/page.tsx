import type { Metadata } from "next";
import { Suspense } from "react";

import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import { FormShell } from "@/components/admin/form-shell";
import { ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { noticeMessage } from "@/lib/admin/notices";
import { getAppSettings } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { updateSettings } from "@/app/(admin)/admin/parametres/actions";

export const metadata: Metadata = {
  title: "Paramètres",
  description: "Fiche entreprise enregistrée.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des paramètres…</p>}>
      <SettingsPanel searchParams={searchParams} />
    </Suspense>
  );
}

async function SettingsPanel({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const notice = noticeMessage(params.notice);
  const result = await getAppSettings();

  return (
    <ModuleFrame
      title="Paramètres"
      description="Fiche entreprise. Le nom, le téléphone, l'e-mail, l'adresse et WhatsApp renseignés ici s'affichent sur le site public."
    >
      {notice ? <QueryMessage message={notice} /> : null}
      {!result.ok ? <QueryMessage message={result.message} /> : null}
      {result.ok && !result.settings ? <QueryMessage message="Aucune fiche entreprise." /> : null}
      {result.ok && result.settings ? (
        <>
          <p className="text-sm text-muted-foreground">
            Dernière mise à jour : {formatDate(result.settings.updated_at)}
          </p>
          <FormShell action={updateSettings} submitLabel="Enregistrer la fiche">
            <input type="hidden" name="id" value={result.settings.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SettingField label="Nom" name="companyName" defaultValue={result.settings.company_name} />
              <SettingField label="Téléphone" name="phone" defaultValue={result.settings.phone ?? ""} />
              <SettingField label="E-mail" name="email" type="email" defaultValue={result.settings.email ?? ""} />
              <SettingField label="WhatsApp" name="whatsapp" defaultValue={result.settings.whatsapp ?? ""} />
              <SettingField label="Adresse" name="address" defaultValue={result.settings.address ?? ""} />
            </div>
            <div className={fieldClass}>
              <label className={labelClass} htmlFor="about">
                Présentation
              </label>
              <textarea
                id="about"
                name="about"
                defaultValue={result.settings.about ?? ""}
                className={`${controlClass} min-h-24 py-2`}
              />
            </div>
          </FormShell>
        </>
      ) : null}
    </ModuleFrame>
  );
}

function SettingField({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} type={type} defaultValue={defaultValue} className={controlClass} />
    </div>
  );
}
