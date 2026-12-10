-- Permet à la gestion des clients de mettre à jour uniquement la disponibilité
-- d'un véhicule lors d'une location ou d'une vente, sans droit de modifier la fiche.
-- À exécuter dans l'éditeur SQL Supabase. Ne supprime aucune donnée.

create or replace function public.set_vehicle_availability(
  target uuid,
  next_status public.vehicle_availability
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (
    public.has_access('vehicles', 'edit')
    or (
      public.has_access('reservations', 'edit')
      and next_status in ('available', 'rented')
    )
    or (
      public.has_access('sales', 'edit')
      and next_status = 'sold'
    )
  ) then
    raise exception 'Action non autorisée.';
  end if;

  update public.vehicles
  set availability = next_status,
      updated_at = now()
  where id = target;

  if not found then
    raise exception 'Véhicule introuvable.';
  end if;
end;
$$;

revoke all on function public.set_vehicle_availability(uuid, public.vehicle_availability) from public;
grant execute on function public.set_vehicle_availability(uuid, public.vehicle_availability) to authenticated;
