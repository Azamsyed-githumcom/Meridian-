-- 009_indexes_and_grants.sql
-- Performance indexes, API grants and verification queries.

begin;

create index if not exists products_public_category_idx
  on public.products(status, is_published, category_id, published_at desc);
create index if not exists products_supplier_status_idx
  on public.products(supplier_id, status);
create index if not exists products_name_lower_idx
  on public.products(lower(name));

create index if not exists quotations_supplier_status_idx
  on public.quotations(supplier_id, status, created_at desc);
create index if not exists quotations_buyer_created_idx
  on public.quotations(buyer_id, created_at desc);

create index if not exists orders_supplier_status_idx
  on public.orders(supplier_id, status, placed_at desc);
create index if not exists orders_buyer_placed_idx
  on public.orders(buyer_id, placed_at desc);

create index if not exists inquiries_supplier_status_idx
  on public.inquiries(supplier_id, status, created_at desc);

create index if not exists messages_conversation_read_idx
  on public.messages(conversation_id, read);
create index if not exists notifications_user_read_idx
  on public.notifications(user_id, read, created_at desc);
create index if not exists conversations_supplier_unread_idx
  on public.conversations(supplier_id, unread_for_supplier);
create index if not exists supplier_payouts_supplier_status_idx
  on public.supplier_payouts(supplier_id, status);

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant select on public.public_suppliers to anon, authenticated;

revoke all on function public.link_leads_to_buyer(uuid) from public, anon, authenticated;
revoke all on function public.ensure_quotation_conversation(uuid, uuid, text, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.notify_user(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.notify_admins(text, text, text, text) from public, anon, authenticated;
revoke all on function public.log_activity(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.user_id_for_email(text) from public, anon, authenticated;
revoke all on function public.promote_user_to_admin(text) from public, anon, authenticated;

grant execute on function public.create_quotation(jsonb) to anon, authenticated;
grant execute on function public.create_inquiry(jsonb) to anon, authenticated;
grant execute on function public.set_inquiry_status(uuid, text) to authenticated;
grant execute on function public.accept_quotation(uuid, text) to authenticated;
grant execute on function public.supplier_submit_product(uuid) to authenticated;
grant execute on function public.supplier_respond_quotation(uuid, numeric, text, text, date, text) to authenticated;
grant execute on function public.supplier_update_quotation_status(uuid, text) to authenticated;
grant execute on function public.admin_review_product(uuid, text, text) to authenticated;
grant execute on function public.admin_set_product_publication(uuid, boolean) to authenticated;
grant execute on function public.update_order_status(uuid, text, text, text, text) to authenticated;
grant execute on function public.update_order_payment(uuid, text, text) to authenticated;
grant execute on function public.reply_conversation(uuid, text) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.request_payout(numeric, text, text) to authenticated;
grant execute on function public.admin_delete_account(uuid) to authenticated;

commit;

-- Verification (run manually after all migrations):
-- select count(*) as categories from public.categories;                         -- expected 14
-- select tablename, rowsecurity from pg_tables
--   where schemaname = 'public' order by tablename;                              -- all true
-- select id, public, file_size_limit from storage.buckets
--   where id in ('product-images', 'product-documents', 'inquiry-attachments'); -- all private
-- select policyname, tablename from pg_policies
--   where schemaname in ('public', 'storage') order by tablename, policyname;
