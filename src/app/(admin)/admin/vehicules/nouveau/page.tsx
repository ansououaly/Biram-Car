import type { Metadata } from "next";

import { BackLink } from "@/components/admin/back-link";
import { FormShell } from "@/components/admin/form-shell";
import { ModuleFrame } from "@/components/admin/module-frame";
import { PhotoField } from "@/components/admin/photo-field";
import { VehicleFields } from "@/components/admin/vehicle-fields";
import { createVehicle } from "@/app/(admin)/admin/vehicules/actions";

export const metadata: Metadata = {
  title: "Nouveau véhicule",
  description: "Ajouter un véhicule au parc.",
};

export default function NewVehiclePage() {
  return (
    <ModuleFrame title="Nouveau véhicule" description="Le véhicule reste en brouillon tant qu'il n'est pas publié.">
      <BackLink href="/admin/vehicules">Retour à la liste</BackLink>
      <FormShell action={createVehicle} submitLabel="Ajouter le véhicule">
        <VehicleFields />
        <PhotoField coverMode="required" />
      </FormShell>
    </ModuleFrame>
  );
}
