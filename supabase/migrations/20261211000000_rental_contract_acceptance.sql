-- Enregistre la version du contrat de location et l'heure d'acceptation
-- sur la réservation. L'heure est celle du serveur.
-- À exécuter dans l'éditeur SQL Supabase. Ne supprime aucune donnée.

alter table public.rental_requests
  add column if not exists contract_version text,
  add column if not exists contract_accepted_at timestamptz;

alter table public.rental_requests
  drop constraint if exists rental_requests_contract_pair;

alter table public.rental_requests
  add constraint rental_requests_contract_pair
  check (
    (contract_version is null and contract_accepted_at is null)
    or (contract_version is not null and contract_accepted_at is not null)
  );

drop function if exists public.submit_vehicle_request(uuid, text, text, text, text, text, date, date);
drop function if exists public.submit_vehicle_request(uuid, text, text, text, text, text, date, date, boolean, text);

create function public.submit_vehicle_request(
  p_vehicle_id uuid,
  p_intent text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_message text,
  p_start_date date,
  p_end_date date,
  p_contract_accepted boolean default false,
  p_contract_version text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  vehicle public.vehicles%rowtype;
  customer_id uuid;
begin
  if p_intent not in ('rental', 'sale')
    or char_length(trim(p_full_name)) < 2
    or char_length(trim(p_phone)) < 6
    or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  then
    return 'invalid';
  end if;

  select * into vehicle
  from public.vehicles
  where id = p_vehicle_id
    and published = true;

  if not found then
    return 'missing_vehicle';
  end if;

  if p_intent = 'rental' and vehicle.offer_type = 'sale' then
    return 'not_for_rent';
  end if;

  if p_intent = 'sale' and vehicle.offer_type = 'rental' then
    return 'not_for_sale';
  end if;

  if p_intent = 'rental' and vehicle.availability in ('sold', 'unavailable') then
    return 'unavailable';
  end if;

  if p_intent = 'sale' and vehicle.availability = 'sold' then
    return 'sold';
  end if;

  if p_intent = 'rental' then
    if p_contract_accepted is not true or p_contract_version is distinct from 'BIRAM-LOCATION-2026-12' then
      return 'contract_required';
    end if;

    if p_start_date is null or p_end_date is null or p_end_date < p_start_date or p_start_date < current_date then
      return 'invalid';
    end if;

    if exists (
      select 1
      from public.rental_requests
      where vehicle_id = vehicle.id
        and status in ('confirmed', 'in_progress')
        and start_date <= p_end_date
        and end_date >= p_start_date
    ) then
      return 'conflict';
    end if;
  end if;

  select id into customer_id
  from public.customers
  where email = lower(trim(p_email));

  if customer_id is null then
    begin
      insert into public.customers (full_name, email, phone)
      values (trim(p_full_name), lower(trim(p_email)), trim(p_phone))
      returning id into customer_id;
    exception
      when unique_violation then
        select id into customer_id
        from public.customers
        where email = lower(trim(p_email));
    end;
  end if;

  if p_intent = 'rental' then
    insert into public.rental_requests (
      vehicle_id,
      customer_id,
      start_date,
      end_date,
      status,
      message,
      contract_version,
      contract_accepted_at
    )
    values (
      vehicle.id,
      customer_id,
      p_start_date,
      p_end_date,
      'pending',
      nullif(trim(coalesce(p_message, '')), ''),
      p_contract_version,
      now()
    );

    return 'ok_rental';
  end if;

  insert into public.sale_inquiries (vehicle_id, customer_id, status, message)
  values (
    vehicle.id,
    customer_id,
    'new',
    nullif(trim(coalesce(p_message, '')), '')
  );

  return 'ok_sale';
end;
$$;

revoke all on function public.submit_vehicle_request(uuid, text, text, text, text, text, date, date, boolean, text) from public;
grant execute on function public.submit_vehicle_request(uuid, text, text, text, text, text, date, date, boolean, text) to anon, authenticated;
