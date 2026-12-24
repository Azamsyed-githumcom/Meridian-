-- 007_storage_policies.sql
-- Private buckets and path-based storage access policies.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('product-documents', 'product-documents', false, 20971520, array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain', 'image/jpeg', 'image/png']),
  ('inquiry-attachments', 'inquiry-attachments', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_select" on storage.objects;
create policy "product_images_select"
  on storage.objects for select
  to anon, authenticated
  using (
    storage.objects.bucket_id = 'product-images'
    and exists (
      select 1 from public.product_images pi
      where pi.storage_path = storage.objects.name
        and public.can_access_product(pi.product_id)
    )
  );

drop policy if exists "product_images_insert" on storage.objects;
create policy "product_images_insert"
  on storage.objects for insert
  to authenticated
  with check (
    storage.objects.bucket_id = 'product-images'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_images_update" on storage.objects;
create policy "product_images_update"
  on storage.objects for update
  to authenticated
  using (
    storage.objects.bucket_id = 'product-images'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  )
  with check (
    storage.objects.bucket_id = 'product-images'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_images_delete" on storage.objects;
create policy "product_images_delete"
  on storage.objects for delete
  to authenticated
  using (
    storage.objects.bucket_id = 'product-images'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_documents_select" on storage.objects;
create policy "product_documents_select"
  on storage.objects for select
  to authenticated
  using (
    storage.objects.bucket_id = 'product-documents'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.product_documents pd
        join public.products p on p.id = pd.product_id
        where pd.storage_path = storage.objects.name
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_documents_insert" on storage.objects;
create policy "product_documents_insert"
  on storage.objects for insert
  to authenticated
  with check (
    storage.objects.bucket_id = 'product-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_documents_update" on storage.objects;
create policy "product_documents_update"
  on storage.objects for update
  to authenticated
  using (
    storage.objects.bucket_id = 'product-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  )
  with check (
    storage.objects.bucket_id = 'product-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "product_documents_delete" on storage.objects;
create policy "product_documents_delete"
  on storage.objects for delete
  to authenticated
  using (
    storage.objects.bucket_id = 'product-documents'
    and (
      public.is_admin()
      or exists (
        select 1 from public.products p
        where p.id::text = (storage.foldername(storage.objects.name))[1]
          and p.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "inquiry_attachments_insert" on storage.objects;
drop policy if exists "inquiry_attachments_update" on storage.objects;
drop policy if exists "inquiry_attachments_anon_insert" on storage.objects;
-- Inquiry attachment upload is intentionally denied until an inquiry-aware,
-- server-validated upload workflow exists. There is deliberately no policy
-- that permits INSERT or UPDATE for anon or authenticated users.

drop policy if exists "inquiry_attachments_select" on storage.objects;
create policy "inquiry_attachments_select"
  on storage.objects for select
  to authenticated
  using (
    storage.objects.bucket_id = 'inquiry-attachments'
    and (
      public.is_admin()
      or exists (
        select 1 from public.inquiries i
        where i.attachment_path = storage.objects.name
          and i.supplier_id = auth.uid()
      )
    )
  );

drop policy if exists "inquiry_attachments_delete" on storage.objects;
create policy "inquiry_attachments_delete"
  on storage.objects for delete
  to authenticated
  using (
    storage.objects.bucket_id = 'inquiry-attachments'
    and public.is_admin()
  );

commit;
