-- 004_commerce_tables.sql
-- Quotations, inquiries, orders, messaging, notifications, cart, payouts and audit logs.

begin;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid references public.profiles(id) on delete set null,
  supplier_id uuid references public.profiles(id) on delete set null,
  product_id text,
  product_name text not null default '',
  name text not null,
  email text not null,
  phone text not null default '',
  company text not null default '',
  country text not null default '',
  message text not null default '',
  source text not null default 'PRODUCT',
  status text not null default 'NEW' check (status in ('NEW', 'REPLIED', 'CLOSED')),
  attachment_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists inquiries_buyer_idx on public.inquiries(buyer_id);
create index if not exists inquiries_supplier_idx on public.inquiries(supplier_id);
create index if not exists inquiries_email_idx on public.inquiries(lower(email));
create index if not exists inquiries_created_idx on public.inquiries(created_at desc);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default public.next_quotation_reference(),
  buyer_id uuid references public.profiles(id) on delete set null,
  supplier_id uuid references public.profiles(id) on delete set null,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  submission_id text,
  product_id text,
  product_name text not null default '',
  category text not null default '',
  quantity integer not null default 1 check (quantity >= 1),
  target_price numeric(14, 2),
  destination text not null default '',
  country text not null default '',
  message text not null default '',
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null default '',
  buyer_company text not null default '',
  is_guest boolean not null default true,
  status text not null default 'SUBMITTED' check (status in ('SUBMITTED', 'UNDER_REVIEW', 'QUOTED', 'ACCEPTED', 'DECLINED', 'EXPIRED')),
  lead_status text not null default 'NEW' check (lead_status in ('NEW', 'REVIEWING', 'QUOTED', 'CLOSED')),
  quoted_price numeric(14, 2),
  quoted_currency text not null default 'CAD',
  lead_time text,
  valid_until date,
  supplier_note text,
  pricing jsonb,
  quoted_availability text,
  required_by text,
  quoted_by text,
  admin_decision text,
  admin_decision_at timestamptz,
  rejection_reason text,
  internal_notes text,
  follow_up_at timestamptz,
  expires_at timestamptz,
  whats_app_opened_at timestamptz,
  whats_app_sent_at timestamptz,
  email_prepared_at timestamptz,
  email_sent_at timestamptz,
  sent_at timestamptz,
  sent_via text check (sent_via in ('WHATSAPP', 'EMAIL', 'DASHBOARD', 'OTHER')),
  linked_buyer_at timestamptz,
  linked_by uuid references public.profiles(id) on delete set null,
  responded_at timestamptz,
  order_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists quotations_buyer_idx on public.quotations(buyer_id);
create index if not exists quotations_supplier_idx on public.quotations(supplier_id);
create index if not exists quotations_email_idx on public.quotations(lower(buyer_email));
create index if not exists quotations_status_idx on public.quotations(status, lead_status);
create index if not exists quotations_created_idx on public.quotations(created_at desc);
create index if not exists quotations_submission_idx on public.quotations(submission_id) where submission_id is not null;

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  product_id text,
  part_number text,
  product_name text not null,
  quantity integer not null default 1 check (quantity >= 1),
  target_price numeric(14, 2),
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists quotation_items_quotation_idx on public.quotation_items(quotation_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default public.next_order_number(),
  quotation_id uuid references public.quotations(id) on delete set null,
  buyer_id uuid references public.profiles(id) on delete set null,
  supplier_id uuid references public.profiles(id) on delete set null,
  product_id text,
  product_name text not null default '',
  quantity integer not null default 1 check (quantity >= 1),
  unit_price numeric(14, 2) not null default 0 check (unit_price >= 0),
  shipping_cost numeric(14, 2) not null default 0 check (shipping_cost >= 0),
  tax numeric(14, 2) not null default 0 check (tax >= 0),
  total numeric(14, 2) not null default 0 check (total >= 0),
  currency text not null default 'CAD',
  status text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
  payment_status text not null default 'UNPAID' check (payment_status in ('UNPAID', 'PENDING', 'PAID', 'REFUNDED')),
  payment_method text,
  buyer_name text not null default '',
  buyer_email text not null default '',
  buyer_phone text not null default '',
  buyer_company text not null default '',
  shipping_address jsonb not null default '{}'::jsonb,
  tracking_number text,
  carrier text,
  notes text,
  placed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_buyer_idx on public.orders(buyer_id);
create index if not exists orders_supplier_idx on public.orders(supplier_id);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_placed_idx on public.orders(placed_at desc);
create index if not exists orders_quotation_idx on public.orders(quotation_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'quotations_order_id_fkey'
  ) then
    alter table public.quotations
      add constraint quotations_order_id_fkey
      foreign key (order_id) references public.orders(id) on delete set null;
  end if;
end $$;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text,
  part_number text,
  product_name text not null,
  quantity integer not null default 1 check (quantity >= 1),
  unit_price numeric(14, 2) not null default 0 check (unit_price >= 0),
  line_total numeric(14, 2) not null default 0 check (line_total >= 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null default '',
  payment_status text not null default '',
  note text not null default '',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_idx on public.order_events(order_id, created_at desc);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  quantity integer not null default 1 check (quantity >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists cart_items_user_idx on public.cart_items(user_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null default '',
  type text not null default 'SYSTEM',
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, read, created_at desc);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid references public.quotations(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  supplier_id uuid not null references public.profiles(id) on delete cascade,
  buyer_id uuid references public.profiles(id) on delete set null,
  buyer_name text not null default '',
  buyer_email text not null default '',
  subject text not null default '',
  last_message text not null default '',
  last_message_at timestamptz not null default now(),
  unread_for_supplier integer not null default 0 check (unread_for_supplier >= 0),
  unread_for_buyer integer not null default 0 check (unread_for_buyer >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_supplier_idx on public.conversations(supplier_id, last_message_at desc);
create index if not exists conversations_buyer_idx on public.conversations(buyer_id);
create unique index if not exists conversations_quotation_supplier_uidx on public.conversations(quotation_id, supplier_id) where quotation_id is not null;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_role text not null check (sender_role in ('BUYER', 'SUPPLIER', 'ADMIN')),
  sender_name text not null default '',
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages(conversation_id, created_at);

create table if not exists public.supplier_payouts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default public.next_payout_reference(),
  supplier_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'CAD',
  status text not null default 'PENDING' check (status in ('PENDING', 'PROCESSING', 'PAID', 'REJECTED')),
  method text not null default 'Bank Transfer',
  note text not null default '',
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists supplier_payouts_supplier_idx on public.supplier_payouts(supplier_id, created_at desc);

create table if not exists public.supplier_settings (
  supplier_id uuid primary key references public.profiles(id) on delete cascade,
  notify_new_leads boolean not null default true,
  notify_orders boolean not null default true,
  notify_messages boolean not null default true,
  notify_quotes boolean not null default true,
  notify_products boolean not null default true,
  marketing boolean not null default false,
  email_notifications boolean not null default true,
  currency text not null default 'CAD',
  timezone text not null default 'America/Edmonton',
  language text not null default 'en-CA',
  min_order_value numeric(14, 2),
  low_stock_alerts boolean not null default false,
  auto_quote_reply boolean not null default false,
  payout_method text not null default 'Bank Transfer',
  payout_details text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null default '',
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_idx on public.activity_logs(created_at desc);
create index if not exists activity_logs_actor_idx on public.activity_logs(actor_id);
create index if not exists activity_logs_entity_idx on public.activity_logs(entity_type, entity_id);

commit;
