import type { Metadata } from "next";
import Link from "next/link";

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
      <Link href="/admin/vehicules" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Retour à la liste
      </Link>
      <FormShell action={createVehicle} submitLabel="Ajouter le véhicule">
        <VehicleFields />
        <PhotoField coverMode="required" />
      </FormShell>
    </ModuleFrame>
  );
}
