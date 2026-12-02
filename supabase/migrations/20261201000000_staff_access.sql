-- Droits du personnel : visualiser ou modifier chaque partie.
-- À exécuter dans l'éditeur SQL Supabase. Ne supprime aucune donnée.

alter table public.profiles
  add column if not exists access jsonb not null default '{
    "dashboard": "edit",
    "vehicles": "edit",
    "maintenance": "edit",
    "customers": "edit",
    "reservations": "edit",
    "sales": "edit",
    "payments": "edit",
    "expenses": "edit",
    "settings": "edit"
  }'::jsonb;

create or replace function public.has_access(target text, needed text)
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
      and (
        role = 'admin'
        or (
          role = 'agent'
          and case coalesce(access ->> target, 'edit')
            when 'edit' then needed in ('view', 'edit')
            when 'view' then needed = 'view'
            else false
          end
        )
      )
  );
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Seul un administrateur peut modifier un rôle.';
  end if;

  if new.access is distinct from old.access and not public.is_admin() then
    raise exception 'Seul un administrateur peut modifier les droits.';
  end if;

  return new;
end;
$$;

revoke all on function public.has_access(text, text) from public;
grant execute on function public.has_access(text, text) to anon, authenticated;

drop policy if exists vehicles_public_read on public.vehicles;
drop policy if exists vehicles_staff_write on public.vehicles;
drop policy if exists vehicles_staff_update on public.vehicles;
drop policy if exists vehicles_staff_delete on public.vehicles;
drop policy if exists vehicle_images_public_read on public.vehicle_images;
drop policy if exists vehicle_images_staff_write on public.vehicle_images;
drop policy if exists vehicle_images_staff_update on public.vehicle_images;
drop policy if exists vehicle_images_staff_delete on public.vehicle_images;
drop policy if exists customers_staff_all on public.customers;
drop policy if exists rental_requests_staff_all on public.rental_requests;
drop policy if exists sale_inquiries_staff_all on public.sale_inquiries;
drop policy if exists payments_staff_all on public.payments;
drop policy if exists expenses_staff_all on public.expenses;
drop policy if exists maintenance_staff_all on public.maintenance_records;
drop policy if exists contact_messages_staff_select on public.contact_messages;
drop policy if exists app_settings_staff_update on public.app_settings;
drop policy if exists vehicle_images_storage_insert on storage.objects;
drop policy if exists vehicle_images_storage_update on storage.objects;
drop policy if exists vehicle_images_storage_delete on storage.objects;

create policy vehicles_public_read
on public.vehicles for select
to anon, authenticated
using (
  published
  or public.has_access('vehicles', 'view')
  or public.has_access('reservations', 'view')
  or public.has_access('sales', 'view')
  or public.has_access('maintenance', 'view')
  or public.has_access('payments', 'view')
  or public.has_access('expenses', 'view')
);

create policy vehicles_staff_write
on public.vehicles for insert
to authenticated
with check (public.has_access('vehicles', 'edit'));

create policy vehicles_staff_update
on public.vehicles for update
to authenticated
using (public.has_access('vehicles', 'edit'))
with check (public.has_access('vehicles', 'edit'));

create policy vehicles_staff_delete
on public.vehicles for delete
to authenticated
using (public.has_access('vehicles', 'edit'));

create policy vehicle_images_public_read
on public.vehicle_images for select
to anon, authenticated
using (
  public.has_access('vehicles', 'view')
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
with check (public.has_access('vehicles', 'edit'));

create policy vehicle_images_staff_update
on public.vehicle_images for update
to authenticated
using (public.has_access('vehicles', 'edit'))
with check (public.has_access('vehicles', 'edit'));

create policy vehicle_images_staff_delete
on public.vehicle_images for delete
to authenticated
using (public.has_access('vehicles', 'edit'));

create policy customers_staff_select
on public.customers for select
to authenticated
using (
  public.has_access('customers', 'view')
  or public.has_access('reservations', 'view')
  or public.has_access('sales', 'view')
  or public.has_access('payments', 'view')
);

create policy customers_staff_insert
on public.customers for insert
to authenticated
with check (
  public.has_access('customers', 'edit')
  or public.has_access('reservations', 'edit')
  or public.has_access('sales', 'edit')
);

create policy customers_staff_update
on public.customers for update
to authenticated
using (public.has_access('customers', 'edit'))
with check (public.has_access('customers', 'edit'));

create policy customers_staff_delete
on public.customers for delete
to authenticated
using (public.has_access('customers', 'edit'));

create policy rental_requests_staff_select
on public.rental_requests for select
to authenticated
using (
  public.has_access('reservations', 'view')
  or public.has_access('payments', 'view')
);

create policy rental_requests_staff_insert
on public.rental_requests for insert
to authenticated
with check (public.has_access('reservations', 'edit'));

create policy rental_requests_staff_update
on public.rental_requests for update
to authenticated
using (public.has_access('reservations', 'edit'))
with check (public.has_access('reservations', 'edit'));

create policy rental_requests_staff_delete
on public.rental_requests for delete
to authenticated
using (public.has_access('reservations', 'edit'));

create policy sale_inquiries_staff_select
on public.sale_inquiries for select
to authenticated
using (
  public.has_access('sales', 'view')
  or public.has_access('payments', 'view')
);

create policy sale_inquiries_staff_insert
on public.sale_inquiries for insert
to authenticated
with check (public.has_access('sales', 'edit'));

create policy sale_inquiries_staff_update
on public.sale_inquiries for update
to authenticated
using (public.has_access('sales', 'edit'))
with check (public.has_access('sales', 'edit'));

create policy sale_inquiries_staff_delete
on public.sale_inquiries for delete
to authenticated
using (public.has_access('sales', 'edit'));

create policy payments_staff_select
on public.payments for select
to authenticated
using (public.has_access('payments', 'view'));

create policy payments_staff_insert
on public.payments for insert
to authenticated
with check (public.has_access('payments', 'edit'));

create policy payments_staff_update
on public.payments for update
to authenticated
using (public.has_access('payments', 'edit'))
with check (public.has_access('payments', 'edit'));

create policy payments_staff_delete
on public.payments for delete
to authenticated
using (public.has_access('payments', 'edit'));

create policy expenses_staff_select
on public.expenses for select
to authenticated
using (public.has_access('expenses', 'view'));

create policy expenses_staff_insert
on public.expenses for insert
to authenticated
with check (public.has_access('expenses', 'edit'));

create policy expenses_staff_update
on public.expenses for update
to authenticated
using (public.has_access('expenses', 'edit'))
with check (public.has_access('expenses', 'edit'));

create policy expenses_staff_delete
on public.expenses for delete
to authenticated
using (public.has_access('expenses', 'edit'));

create policy maintenance_staff_select
on public.maintenance_records for select
to authenticated
using (public.has_access('maintenance', 'view'));

create policy maintenance_staff_insert
on public.maintenance_records for insert
to authenticated
with check (public.has_access('maintenance', 'edit'));

create policy maintenance_staff_update
on public.maintenance_records for update
to authenticated
using (public.has_access('maintenance', 'edit'))
with check (public.has_access('maintenance', 'edit'));

create policy maintenance_staff_delete
on public.maintenance_records for delete
to authenticated
using (public.has_access('maintenance', 'edit'));

create policy contact_messages_staff_select
on public.contact_messages for select
to authenticated
using (public.has_access('dashboard', 'view'));

create policy app_settings_staff_update
on public.app_settings for update
to authenticated
using (public.has_access('settings', 'edit'))
with check (public.has_access('settings', 'edit'));

create policy vehicle_images_storage_insert
on storage.objects for insert
to authenticated
with check (bucket_id = 'vehicle-images' and public.has_access('vehicles', 'edit'));

create policy vehicle_images_storage_update
on storage.objects for update
to authenticated
using (bucket_id = 'vehicle-images' and public.has_access('vehicles', 'edit'))
with check (bucket_id = 'vehicle-images' and public.has_access('vehicles', 'edit'));

create policy vehicle_images_storage_delete
on storage.objects for delete
to authenticated
using (bucket_id = 'vehicle-images' and public.has_access('vehicles', 'edit'));
