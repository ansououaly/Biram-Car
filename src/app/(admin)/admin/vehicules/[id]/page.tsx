import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ConfirmForm, PendingButton } from "@/components/admin/confirm-form";
import { FormShell } from "@/components/admin/form-shell";
import { ModuleFrame, QueryMessage } from "@/components/admin/module-frame";
import { PhotoField } from "@/components/admin/photo-field";
import { VehicleFields } from "@/components/admin/vehicle-fields";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";
import { noticeMessage } from "@/lib/admin/notices";
import { getAdminVehicle } from "@/lib/admin/queries";
import {
  addVehiclePhotos,
  deleteVehicle,
  deleteVehiclePhoto,
  setVehicleCover,
  updateVehicle,
} from "@/app/(admin)/admin/vehicules/actions";

type VehicleEditorProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Modifier un véhicule",
  description: "Modifier un véhicule et ses photos.",
};

export default function EditVehiclePage({ params, searchParams }: VehicleEditorProps) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement du véhicule…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: VehicleEditorProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const result = await getAdminVehicle(id);
  const notice = noticeMessage(query.notice);

  if (!result.ok && result.status === "missing") {
    notFound();
  }

  if (!result.ok) {
    return (
      <ModuleFrame title="Véhicule" description="La fiche n'a pas pu être chargée.">
        <QueryMessage message="Les données du véhicule n'ont pas pu être lues." />
      </ModuleFrame>
    );
  }

  const { vehicle, images } = result;

  return (
    <ModuleFrame
      title={`${vehicle.brand} ${vehicle.model}`}
      description="Modifiez la fiche, la publication et les photos."
    >
      <Link href="/admin/vehicules" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Retour à la liste
      </Link>
      {notice ? <QueryMessage message={notice} /> : null}
      <FormShell action={updateVehicle} submitLabel="Enregistrer">
        <input type="hidden" name="id" value={vehicle.id} />
        <VehicleFields vehicle={vehicle} />
      </FormShell>
      <section className="grid gap-4">
        <h2 className="text-2xl text-primary">Photos</h2>
        {images.length === 0 ? <QueryMessage message="Aucune photo pour ce véhicule." /> : null}
        {images.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image) => (
              <li key={image.id} className="grid gap-3 rounded-3xl border border-border bg-card p-3 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <VehiclePhoto
                  src={image.url}
                  alt={image.isCover ? "Photo de couverture" : "Photo du véhicule"}
                  className="aspect-[16/10] w-full rounded-lg object-cover"
                />
                <p className="text-sm font-medium text-primary">{image.isCover ? "Couverture" : "Photo"}</p>
                <div className="flex flex-wrap gap-2">
                  {image.isCover ? null : (
                    <form action={setVehicleCover}>
                      <input type="hidden" name="id" value={vehicle.id} />
                      <input type="hidden" name="imageId" value={image.id} />
                      <PendingButton idle="Définir comme couverture" />
                    </form>
                  )}
                  <ConfirmForm action={deleteVehiclePhoto} message="Retirer cette photo ?">
                    <input type="hidden" name="id" value={vehicle.id} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <PendingButton idle="Retirer" tone="danger" />
                  </ConfirmForm>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <FormShell action={addVehiclePhotos} submitLabel="Ajouter les photos">
          <input type="hidden" name="id" value={vehicle.id} />
          <PhotoField coverMode="optional" />
        </FormShell>
      </section>
      <section className="rounded-3xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:p-7">
        <h2 className="text-xl text-primary">Suppression</h2>
        <p className="mt-2 mb-4 text-sm text-muted-foreground">
          Un véhicule lié à une demande de location ou de vente ne peut pas être supprimé.
        </p>
        <ConfirmForm action={deleteVehicle} message="Supprimer ce véhicule et ses photos ?">
          <input type="hidden" name="id" value={vehicle.id} />
          <PendingButton idle="Supprimer le véhicule" pendingLabel="Suppression…" tone="danger" />
        </ConfirmForm>
      </section>
    </ModuleFrame>
  );
}
