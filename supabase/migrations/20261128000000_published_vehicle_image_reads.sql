-- Limite la lecture publique des photos aux véhicules publiés.
-- À exécuter dans l'éditeur SQL Supabase. Ne désactive pas RLS.

drop policy if exists vehicle_images_storage_read on storage.objects;

create policy vehicle_images_storage_read
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'vehicle-images'
  and (
    public.is_staff()
    or exists (
      select 1
      from public.vehicles
      where vehicles.published
        and storage.objects.name like (vehicles.id::text || '/%')
    )
  )
);
