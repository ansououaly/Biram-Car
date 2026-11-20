import { controlClass, fieldClass, labelClass } from "@/components/admin/controls";
import {
  AVAILABILITY_LABELS,
  FUEL_LABELS,
  OFFER_LABELS,
  TRANSMISSION_LABELS,
} from "@/lib/vehicles/labels";
import {
  FUEL_TYPES,
  OFFER_TYPES,
  TRANSMISSIONS,
  VEHICLE_AVAILABILITIES,
  type Vehicle,
} from "@/types/domain";

export function VehicleFields({ vehicle }: { vehicle?: Vehicle }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Marque" name="brand" defaultValue={vehicle?.brand} />
        <Field label="Modèle" name="model" defaultValue={vehicle?.model} />
        <Field label="Année" name="year" type="number" defaultValue={vehicle ? String(vehicle.year) : undefined} />
        <Field label="Catégorie" name="category" defaultValue={vehicle?.category} />
        <Choice
          label="Transmission"
          name="transmission"
          value={vehicle?.transmission}
          options={TRANSMISSIONS.map((item) => [item, TRANSMISSION_LABELS[item]])}
        />
        <Choice
          label="Énergie"
          name="fuel"
          value={vehicle?.fuel}
          options={FUEL_TYPES.map((item) => [item, FUEL_LABELS[item]])}
        />
        <Field label="Places" name="seats" type="number" defaultValue={vehicle ? String(vehicle.seats) : undefined} />
        <Field
          label="Kilométrage"
          name="mileage"
          type="number"
          defaultValue={vehicle ? String(vehicle.mileage) : undefined}
        />
        <Choice
          label="Offre"
          name="offerType"
          value={vehicle?.offer_type}
          options={OFFER_TYPES.map((item) => [item, OFFER_LABELS[item]])}
        />
        <Choice
          label="Disponibilité"
          name="availability"
          value={vehicle?.availability}
          options={VEHICLE_AVAILABILITIES.map((item) => [item, AVAILABILITY_LABELS[item]])}
        />
        <Field
          label="Prix / jour"
          name="rentalPrice"
          type="number"
          defaultValue={vehicle?.rental_price_per_day == null ? "" : String(vehicle.rental_price_per_day)}
        />
        <Field
          label="Prix de vente"
          name="salePrice"
          type="number"
          defaultValue={vehicle?.sale_price == null ? "" : String(vehicle.sale_price)}
        />
      </div>
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          defaultValue={vehicle?.description ?? ""}
          className={`${controlClass} min-h-24 py-2`}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-primary">
        <input type="checkbox" name="published" defaultChecked={vehicle?.published ?? false} />
        Publier dans le catalogue
      </label>
    </>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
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

function Choice({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value?: string;
  options: [string, string][];
}) {
  return (
    <div className={fieldClass}>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <select id={name} name={name} className={controlClass} defaultValue={value ?? options[0]?.[0]}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
