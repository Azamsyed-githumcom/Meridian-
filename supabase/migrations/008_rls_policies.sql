-- 008_rls_policies.sql
-- Row Level Security for every application table.

begin;

alter table public.profiles enable row level security;
alter table public.suppliers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_documents enable row level security;
alter table public.product_reviews enable row level security;
alter table public.inquiries enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.cart_items enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.supplier_payouts enable row level security;
alter table public.supplier_settings enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin" on public.profiles for insert to authenticated
  with check (public.is_admin());
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin" on public.profiles for delete to authenticated
  using (public.is_admin());

-- suppliers
drop policy if exists "suppliers_select" on public.suppliers;
create policy "suppliers_select" on public.suppliers for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "suppliers_insert" on public.suppliers;
create policy "suppliers_insert" on public.suppliers for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "suppliers_update" on public.suppliers;
create policy "suppliers_update" on public.suppliers for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "suppliers_delete" on public.suppliers;
create policy "suppliers_delete" on public.suppliers for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- categories
drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public" on public.categories for select to anon, authenticated
  using (true);
drop policy if exists "categories_write_admin" on public.categories;
create policy "categories_write_admin" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- products
drop policy if exists "products_select" on public.products;
create policy "products_select" on public.products for select to anon, authenticated
  using (public.is_admin() or supplier_id = auth.uid() or public.product_is_public(id));
drop policy if exists "products_insert" on public.products;
create policy "products_insert" on public.products for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.is_supplier()
      and supplier_id = auth.uid()
      and status in ('DRAFT', 'PENDING')
      and is_published = false
    )
  );
drop policy if exists "products_update" on public.products;
create policy "products_update" on public.products for update to authenticated
  using (public.is_admin() or (public.is_supplier() and supplier_id = auth.uid()))
  with check (public.is_admin() or (public.is_supplier() and supplier_id = auth.uid()));
drop policy if exists "products_delete" on public.products;
create policy "products_delete" on public.products for delete to authenticated
  using (
    public.is_admin()
    or (supplier_id = auth.uid() and status in ('DRAFT', 'PENDING', 'REJECTED'))
  );

-- product_images
drop policy if exists "product_images_select" on public.product_images;
create policy "product_images_select" on public.product_images for select to anon, authenticated
  using (public.can_access_product(product_id));
drop policy if exists "product_images_write" on public.product_images;
create policy "product_images_write" on public.product_images for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  );

-- product_documents
drop policy if exists "product_documents_select" on public.product_documents;
create policy "product_documents_select" on public.product_documents for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  );
drop policy if exists "product_documents_write" on public.product_documents;
create policy "product_documents_write" on public.product_documents for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  );

-- product_reviews
drop policy if exists "product_reviews_select" on public.product_reviews;
create policy "product_reviews_select" on public.product_reviews for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.supplier_id = auth.uid())
  );
drop policy if exists "product_reviews_admin" on public.product_reviews;
create policy "product_reviews_admin" on public.product_reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- inquiries
drop policy if exists "inquiries_select" on public.inquiries;
create policy "inquiries_select" on public.inquiries for select to authenticated
  using (
    public.is_admin()
    or supplier_id = auth.uid()
    or buyer_id = auth.uid()
    or lower(email) = coalesce(public.current_user_email(), '')
  );
drop policy if exists "inquiries_insert_admin" on public.inquiries;
create policy "inquiries_insert_admin" on public.inquiries for insert to authenticated
  with check (public.is_admin());
drop policy if exists "inquiries_update" on public.inquiries;
create policy "inquiries_update" on public.inquiries for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists "inquiries_delete_admin" on public.inquiries;
create policy "inquiries_delete_admin" on public.inquiries for delete to authenticated
  using (public.is_admin());

-- quotations
drop policy if exists "quotations_select" on public.quotations;
create policy "quotations_select" on public.quotations for select to authenticated
  using (public.can_access_quotation(id));
drop policy if exists "quotations_insert_admin" on public.quotations;
create policy "quotations_insert_admin" on public.quotations for insert to authenticated
  with check (public.is_admin());
drop policy if exists "quotations_update_admin" on public.quotations;
create policy "quotations_update_admin" on public.quotations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "quotations_delete_admin" on public.quotations;
create policy "quotations_delete_admin" on public.quotations for delete to authenticated
  using (public.is_admin());

-- quotation_items
drop policy if exists "quotation_items_select" on public.quotation_items;
create policy "quotation_items_select" on public.quotation_items for select to authenticated
  using (public.can_access_quotation(quotation_id));
drop policy if exists "quotation_items_admin" on public.quotation_items;
create policy "quotation_items_admin" on public.quotation_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders for select to authenticated
  using (public.can_access_order(id));
drop policy if exists "orders_insert_admin" on public.orders;
create policy "orders_insert_admin" on public.orders for insert to authenticated
  with check (public.is_admin());
drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders_delete_admin" on public.orders;
create policy "orders_delete_admin" on public.orders for delete to authenticated
  using (public.is_admin());

-- order_items
drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items for select to authenticated
  using (public.can_access_order(order_id));
drop policy if exists "order_items_admin" on public.order_items;
create policy "order_items_admin" on public.order_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- order_events
drop policy if exists "order_events_select" on public.order_events;
create policy "order_events_select" on public.order_events for select to authenticated
  using (public.can_access_order(order_id));
drop policy if exists "order_events_admin" on public.order_events;
create policy "order_events_admin" on public.order_events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- cart_items
drop policy if exists "cart_items_own" on public.cart_items;
create policy "cart_items_own" on public.cart_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- notifications
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_delete" on public.notifications;
create policy "notifications_delete" on public.notifications for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_insert_admin" on public.notifications;
create policy "notifications_insert_admin" on public.notifications for insert to authenticated
  with check (public.is_admin());

-- conversations
drop policy if exists "conversations_select" on public.conversations;
create policy "conversations_select" on public.conversations for select to authenticated
  using (public.can_access_conversation(id));
drop policy if exists "conversations_insert_admin" on public.conversations;
create policy "conversations_insert_admin" on public.conversations for insert to authenticated
  with check (public.is_admin());
drop policy if exists "conversations_update_admin" on public.conversations;
create policy "conversations_update_admin" on public.conversations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "conversations_delete_admin" on public.conversations;
create policy "conversations_delete_admin" on public.conversations for delete to authenticated
  using (public.is_admin());

-- messages
drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages for select to authenticated
  using (public.can_access_conversation(conversation_id));
drop policy if exists "messages_insert_admin" on public.messages;
create policy "messages_insert_admin" on public.messages for insert to authenticated
  with check (public.is_admin());
drop policy if exists "messages_update_admin" on public.messages;
create policy "messages_update_admin" on public.messages for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "messages_delete_admin" on public.messages;
create policy "messages_delete_admin" on public.messages for delete to authenticated
  using (public.is_admin());

-- supplier_payouts
drop policy if exists "supplier_payouts_select" on public.supplier_payouts;
create policy "supplier_payouts_select" on public.supplier_payouts for select to authenticated
  using (supplier_id = auth.uid() or public.is_admin());
drop policy if exists "supplier_payouts_insert_admin" on public.supplier_payouts;
create policy "supplier_payouts_insert_admin" on public.supplier_payouts for insert to authenticated
  with check (public.is_admin());
drop policy if exists "supplier_payouts_update_admin" on public.supplier_payouts;
create policy "supplier_payouts_update_admin" on public.supplier_payouts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "supplier_payouts_delete_admin" on public.supplier_payouts;
create policy "supplier_payouts_delete_admin" on public.supplier_payouts for delete to authenticated
  using (public.is_admin());

-- supplier_settings
drop policy if exists "supplier_settings_own" on public.supplier_settings;
create policy "supplier_settings_own" on public.supplier_settings for all to authenticated
  using (supplier_id = auth.uid() or public.is_admin())
  with check (supplier_id = auth.uid() or public.is_admin());

-- activity_logs
drop policy if exists "activity_logs_select" on public.activity_logs;
create policy "activity_logs_select" on public.activity_logs for select to authenticated
  using (
    public.is_admin()
    or actor_id = auth.uid()
    or (
      entity_type = 'product'
      and exists (
        select 1 from public.products p
        where p.id::text = entity_id and p.supplier_id = auth.uid()
      )
    )
  );
drop policy if exists "activity_logs_insert_admin" on public.activity_logs;
create policy "activity_logs_insert_admin" on public.activity_logs for insert to authenticated
  with check (public.is_admin());
drop policy if exists "activity_logs_delete_admin" on public.activity_logs;
create policy "activity_logs_delete_admin" on public.activity_logs for delete to authenticated
  using (public.is_admin());

commit;
