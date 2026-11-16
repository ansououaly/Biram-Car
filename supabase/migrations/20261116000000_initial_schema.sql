-- Schéma Biram Car.
-- À exécuter dans le SQL Editor Supabase, ou avec `supabase db push`.
-- Aucune donnée de véhicule, de paiement ou de statistique n'est insérée.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type public.user_role as enum ('admin', 'agent');
create type public.offer_type as enum ('rental', 'sale', 'both');
create type public.fuel_type as enum ('petrol', 'diesel', 'hybrid', 'electric');
create type public.transmission_type as enum ('manual', 'automatic');
create type public.vehicle_availability as enum (
  'available',
  'rented',
  'sold',
  'maintenance',
  'unavailable'
);
create type public.rental_status as enum (
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled'
);
create type public.sale_status as enum (
  'new',
  'contacted',
  'negotiation',
  'sold',
  'cancelled'
);
create type public.payment_kind as enum ('rental', 'sale', 'other');
create type public.payment_status as enum ('pending', 'paid', 'refunded', 'cancelled');
create type public.expense_category as enum (
  'maintenance',
  'insurance',
  'fuel',
  'tax',
  'other'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'agent',
  full_name text not null,
  phone text,
  email text not null,
  created_at timestamptz not null default now(),
  constraint profiles_full_name_length check (char_length(full_name) between 1 and 80)
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text not null,
  year integer not null,
  category text not null,
  transmission public.transmission_type not null,
  fuel public.fuel_type not null,
  seats integer not null,
  mileage integer not null,
  description text not null default '',
  rental_price_per_day integer,
  sale_price integer,
  availability public.vehicle_availability not null default 'available',
  offer_type public.offer_type not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicles_year_range check (year between 1950 and 2100),
  constraint vehicles_seats_positive check (seats between 1 and 60),
  constraint vehicles_mileage_positive check (mileage >= 0),
  constraint vehicles_rental_price_positive check (rental_price_per_day is null or rental_price_per_day >= 0),
  constraint vehicles_sale_price_positive check (sale_price is null or sale_price >= 0),
  constraint vehicles_brand_length check (char_length(brand) between 1 and 80),
  constraint vehicles_model_length check (char_length(model) between 1 and 80)
);

create table public.vehicle_images (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  constraint customers_email_unique unique (email),
  constraint customers_email_length check (char_length(email) between 3 and 160),
  constraint customers_phone_length check (char_length(phone) between 6 and 30)
);

create table public.rental_requests (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  start_date date not null,
  end_date date not null,
  status public.rental_status not null default 'pending',
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_requests_dates check (end_date >= start_date),
  constraint rental_no_overlap exclude using gist (
    vehicle_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (status in ('confirmed', 'in_progress'))
);

create table public.sale_inquiries (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  status public.sale_status not null default 'new',
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  kind public.payment_kind not null,
  amount integer not null,
  status public.payment_status not null default 'pending',
  rental_request_id uuid references public.rental_requests (id) on delete set null,
  sale_inquiry_id uuid references public.sale_inquiries (id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payments_amount_positive check (amount >= 0)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category public.expense_category not null,
  amount integer not null,
  label text not null,
  spent_at date not null,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint expenses_amount_positive check (amount >= 0)
);

create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  title text not null,
  description text,
  cost integer,
  performed_at date not null,
  created_at timestamptz not null default now(),
  constraint maintenance_cost_positive check (cost is null or cost >= 0)
);

create table public.app_settings (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  phone text,
  email text,
  whatsapp text,
  address text,
  about text,
  updated_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now(),
  constraint contact_messages_name_length check (char_length(full_name) between 2 and 80),
  constraint contact_messages_subject_length check (char_length(subject) between 2 and 120),
  constraint contact_messages_message_length check (char_length(message) between 10 and 2000)
);

create index vehicles_published_idx on public.vehicles (published);
create index vehicles_offer_idx on public.vehicles (offer_type);
create index vehicles_brand_idx on public.vehicles (brand);
create index vehicles_category_idx on public.vehicles (category);
create index vehicles_availability_idx on public.vehicles (availability);
create index vehicle_images_vehicle_idx on public.vehicle_images (vehicle_id, sort_order);
create index rental_requests_vehicle_status_idx on public.rental_requests (vehicle_id, status);
create index sale_inquiries_vehicle_idx on public.sale_inquiries (vehicle_id, status);
create index payments_status_idx on public.payments (status, kind);
create index expenses_spent_at_idx on public.expenses (spent_at);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger vehicles_updated_at
before update on public.vehicles
for each row execute function public.set_updated_at();

create trigger rental_requests_updated_at
before update on public.rental_requests
for each row execute function public.set_updated_at();

create trigger sale_inquiries_updated_at
before update on public.sale_inquiries
for each row execute function public.set_updated_at();

create trigger app_settings_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'agent')
  );
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Seul un administrateur peut modifier un rôle.';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
before update on public.profiles
for each row execute function public.protect_profile_role();

create function public.prevent_extra_settings()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.app_settings) >= 1 then
    raise exception 'Une seule fiche entreprise est autorisée.';
  end if;
  return new;
end;
$$;

create trigger app_settings_singleton
before insert on public.app_settings
for each row execute function public.prevent_extra_settings();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_count integer;
begin
  select count(*) into user_count from public.profiles;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'utilisateur'), '@', 1)),
    case when user_count = 0 then 'admin'::public.user_role else 'agent'::public.user_role end
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.app_settings (company_name)
values ('Biram Car');

create function public.submit_contact_message(
  p_full_name text,
  p_email text,
  p_phone text,
  p_subject text,
  p_message text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if char_length(trim(p_full_name)) < 2
    or char_length(trim(p_subject)) < 2
    or char_length(trim(p_message)) < 10
    or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  then
    raise exception 'Message invalide.';
  end if;

  insert into public.contact_messages (full_name, email, phone, subject, message)
  values (
    trim(p_full_name),
    lower(trim(p_email)),
    nullif(trim(coalesce(p_phone, '')), ''),
    trim(p_subject),
    trim(p_message)
  );
end;
$$;

create function public.submit_vehicle_request(
  p_vehicle_id uuid,
  p_intent text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_message text,
  p_start_date date,
  p_end_date date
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
      message
    )
    values (
      vehicle.id,
      customer_id,
      p_start_date,
      p_end_date,
      'pending',
      nullif(trim(coalesce(p_message, '')), '')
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

revoke all on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text) to anon, authenticated;

revoke all on function public.submit_vehicle_request(uuid, text, text, text, text, text, date, date) from public;
grant execute on function public.submit_vehicle_request(uuid, text, text, text, text, text, date, date) to anon, authenticated;

revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on table
  public.profiles,
  public.vehicles,
  public.vehicle_images,
  public.customers,
  public.rental_requests,
  public.sale_inquiries,
  public.payments,
  public.expenses,
  public.maintenance_records,
  public.app_settings,
  public.contact_messages
from anon, authenticated;

grant select on public.vehicles, public.vehicle_images, public.app_settings to anon, authenticated;
grant insert, update, delete on public.vehicles, public.vehicle_images to authenticated;
grant update on public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.customers, public.rental_requests, public.sale_inquiries, public.payments, public.expenses, public.maintenance_records to authenticated;
grant select on public.contact_messages to authenticated;

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_images enable row level security;
alter table public.customers enable row level security;
alter table public.rental_requests enable row level security;
alter table public.sale_inquiries enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.app_settings enable row level security;
alter table public.contact_messages enable row level security;

create policy profiles_select_own
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

create policy profiles_update_own
on public.profiles for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

create policy vehicles_public_read
on public.vehicles for select
to anon, authenticated
using (published or public.is_staff());

create policy vehicles_staff_write
on public.vehicles for insert
to authenticated
with check (public.is_staff());

create policy vehicles_staff_update
on public.vehicles for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy vehicles_staff_delete
on public.vehicles for delete
to authenticated
using (public.is_staff());

create policy vehicle_images_public_read
on public.vehicle_images for select
to anon, authenticated
using (
  public.is_staff()
  or exists (
    select 1
    from public.vehicles
    where vehicles.id = vehicle_images.vehicle_id
      and vehicles.published
  )
);

create policy vehicle_images_staff_write
on public.vehicle_images for insert
to authenticated
with check (public.is_staff());

create policy vehicle_images_staff_update
on public.vehicle_images for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy vehicle_images_staff_delete
on public.vehicle_images for delete
to authenticated
using (public.is_staff());

create policy customers_staff_all
on public.customers for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy rental_requests_staff_all
on public.rental_requests for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy sale_inquiries_staff_all
on public.sale_inquiries for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy payments_staff_all
on public.payments for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy expenses_staff_all
on public.expenses for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy maintenance_staff_all
on public.maintenance_records for all
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy contact_messages_staff_select
on public.contact_messages for select
to authenticated
using (public.is_staff());

create policy app_settings_public_read
on public.app_settings for select
to anon, authenticated
using (true);

create policy app_settings_staff_update
on public.app_settings for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

create view public.dashboard_stats
with (security_invoker = true) as
select
  (select count(*)::integer from public.vehicles) as total_vehicles,
  (select count(*)::integer from public.vehicles where availability = 'available') as available_vehicles,
  (select count(*)::integer from public.vehicles where availability = 'rented') as rented_vehicles,
  (select count(*)::integer from public.vehicles where availability = 'sold') as sold_vehicles,
  (select count(*)::integer from public.rental_requests where status = 'pending') as pending_rentals,
  (select coalesce(sum(amount), 0)::integer from public.payments where kind = 'rental' and status = 'paid') as rental_revenue,
  (select coalesce(sum(amount), 0)::integer from public.payments where kind = 'sale' and status = 'paid') as sale_revenue,
  (select coalesce(sum(amount), 0)::integer from public.expenses) as total_expenses,
  (
    (select coalesce(sum(amount), 0) from public.payments where kind = 'rental' and status = 'paid')
    + (select coalesce(sum(amount), 0) from public.payments where kind = 'sale' and status = 'paid')
    - (select coalesce(sum(amount), 0) from public.expenses)
  )::integer as estimated_profit;

create view public.monthly_revenue
with (security_invoker = true) as
select
  to_char(date_trunc('month', paid_at), 'YYYY-MM') as month,
  coalesce(sum(amount) filter (where kind = 'rental'), 0)::integer as rental_revenue,
  coalesce(sum(amount) filter (where kind = 'sale'), 0)::integer as sale_revenue
from public.payments
where status = 'paid'
  and paid_at is not null
group by date_trunc('month', paid_at)
order by date_trunc('month', paid_at);

revoke all on public.dashboard_stats from public, anon;
revoke all on public.monthly_revenue from public, anon;
grant select on public.dashboard_stats to authenticated;
grant select on public.monthly_revenue to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vehicle-images',
  'vehicle-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy vehicle_images_storage_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'vehicle-images');

create policy vehicle_images_storage_insert
on storage.objects for insert
to authenticated
with check (bucket_id = 'vehicle-images' and public.is_staff());

create policy vehicle_images_storage_update
on storage.objects for update
to authenticated
using (bucket_id = 'vehicle-images' and public.is_staff())
with check (bucket_id = 'vehicle-images' and public.is_staff());

create policy vehicle_images_storage_delete
on storage.objects for delete
to authenticated
using (bucket_id = 'vehicle-images' and public.is_staff());
