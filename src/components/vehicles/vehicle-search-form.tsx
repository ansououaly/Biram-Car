import { Button } from "@/components/ui/button";

const fieldClassName =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function VehicleSearchForm({
  action,
  defaultQuery = "",
  defaultOffer = "",
  showOffer = true,
}: {
  action: string;
  defaultQuery?: string;
  defaultOffer?: string;
  showOffer?: boolean;
}) {
  return (
    <form action={action} className="grid gap-3 md:grid-cols-[1fr_12rem_auto] md:items-end">
      <label className="grid gap-2 text-sm font-medium text-foreground">
        Marque ou modèle
        <input
          className={fieldClassName}
          name="q"
          defaultValue={defaultQuery}
          placeholder="Ex. Corolla"
          maxLength={60}
        />
      </label>
      {showOffer ? (
        <label className="grid gap-2 text-sm font-medium text-foreground">
          Offre
          <select className={fieldClassName} name="offre" defaultValue={defaultOffer}>
            <option value="">Toutes</option>
            <option value="location">Location</option>
            <option value="vente">Vente</option>
          </select>
        </label>
      ) : null}
      <Button type="submit" variant="action" className="w-full md:w-auto">
        Rechercher
      </Button>
    </form>
  );
}
