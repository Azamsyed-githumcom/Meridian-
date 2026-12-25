-- 012_catalogue_publication_and_snapshots.sql
-- Additive catalogue lifecycle and snapshot outbox support.
-- Preserves existing categories, products, media, and the "others" category.

begin;

alter table public.categories
  add column if not exists is_active boolean not null default true;

create index if not exists categories_active_position_idx
  on public.categories(is_active, position);

-- Seed only the missing frontend taxonomy entries. Existing rows are untouched
-- here; the explicit position reconciliation below preserves the desired order.
insert into public.categories
  (slug, name, description, image, image_url, position, subcategories, is_active)
values
  (
    'air-intake-turbocharging',
    'Air Intake & Turbocharging',
    'Turbochargers, intake components and charge-air connections.',
    '/images/categories/engine-components-1000.webp',
    '/images/categories/engine-components-1000.webp',
    4,
    '["Turbochargers and actuators","Intake manifolds","Charge-air hoses and piping"]'::jsonb,
    true
  ),
  (
    'exhaust-aftertreatment',
    'Exhaust & Aftertreatment',
    'Exhaust, emissions and aftertreatment components for heavy equipment and fleets.',
    '/images/categories/engine-components-1000.webp',
    '/images/categories/engine-components-1000.webp',
    5,
    '["EGR coolers and valves","DPF and SCR modules","DEF dosing","Mufflers and exhaust pipes"]'::jsonb,
    true
  ),
  (
    'filters-maintenance',
    'Filters & Maintenance',
    'Filtration and service components for engine, fuel, coolant and hydraulic systems.',
    '/images/categories/engine-components-1000.webp',
    '/images/categories/engine-components-1000.webp',
    6,
    '["Engine and oil filters","Fuel filters and separators","Coolant and hydraulic filters","Service kits"]'::jsonb,
    true
  ),
  (
    'air-systems-brake-components',
    'Air Systems & Brake Components',
    'Air-brake, compressor, starter and pneumatic system components.',
    '/images/categories/brake-components-400.webp',
    '/images/categories/brake-components-400.webp',
    13,
    '["Air compressors and repair kits","Air dryers and reservoirs","Brake valves and chambers"]'::jsonb,
    true
  ),
  (
    'hvac-climate-control',
    'HVAC & Climate Control',
    'Heating, ventilation and air-conditioning parts for equipment and commercial vehicles.',
    '/images/categories/cooling-system-components-1200.webp',
    '/images/categories/cooling-system-components-1200.webp',
    15,
    '["A/C compressors","HVAC cores and blowers","Heater valves and controls"]'::jsonb,
    true
  ),
  (
    'cab-body-components',
    'Cab & Body Components',
    'Cab, body, door, glass, mirror and wiper components for working fleets.',
    '/images/categories/suspension-steering-600.webp',
    '/images/categories/suspension-steering-600.webp',
    17,
    '["Cab doors and glass","Panels and guards","Wipers and mirrors","Door actuators"]'::jsonb,
    true
  ),
  (
    'undercarriage-track-components',
    'Undercarriage & Track Components',
    'Undercarriage and track parts identified in the supplied industrial parts catalogue.',
    '/images/categories/undercarriage-track-components-600.webp',
    '/images/categories/undercarriage-track-components-600.webp',
    19,
    '["Track and undercarriage"]'::jsonb,
    true
  )
on conflict (slug) do nothing;

-- Reconcile display order with the storefront taxonomy, keeping any custom
-- "others" category at the end. No categories are deleted or renamed.
with ordered(slug, position) as (
  values
    ('hydraulic-components', 1),
    ('engine-components', 2),
    ('electrical-components', 3),
    ('air-intake-turbocharging', 4),
    ('exhaust-aftertreatment', 5),
    ('filters-maintenance', 6),
    ('bearings-bushings', 7),
    ('seals-o-rings-gaskets', 8),
    ('fasteners-hardware', 9),
    ('suspension-steering', 10),
    ('transmission-drivetrain', 11),
    ('brake-components', 12),
    ('air-systems-brake-components', 13),
    ('cooling-system-components', 14),
    ('hvac-climate-control', 15),
    ('fuel-system-components', 16),
    ('cab-body-components', 17),
    ('wheels-hubs-axles', 18),
    ('undercarriage-track-components', 19),
    ('drilling-feed-system-components', 20),
    ('others', 21)
)
update public.categories c
set position = ordered.position
from ordered
where c.slug = ordered.slug
  and c.position is distinct from ordered.position;

-- Public eligibility requires an active category, approved product, published
-- flag, and active supplier profile where a supplier is assigned.
create or replace function public.product_is_public(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.products p
    join public.categories c on c.id = p.category_id
    where p.id = p_product_id
      and p.status = 'APPROVED'
      and p.is_published = true
      and c.is_active = true
      and (
        p.supplier_id is null
        or exists (select 1 from public.profiles pr where pr.id = p.supplier_id and pr.active = true)
      )
  );
$$;

create or replace function public.products_require_active_category()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'APPROVED' and new.is_published = true then
    if not exists (
      select 1 from public.categories c
      where c.id = new.category_id and c.is_active = true
    ) then
      raise exception 'Products can only be published in an active category.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists products_require_active_category on public.products;
create trigger products_require_active_category
  before insert or update of status, is_published, category_id on public.products
  for each row execute function public.products_require_active_category();

-- Durable outbox consumed by the Node snapshot worker. Only events that can
-- change public catalogue visibility are queued; pending submissions do not
-- trigger rebuilds until they become public.
create table if not exists public.catalogue_change_events (
  id bigserial primary key,
  entity_type text not null check (entity_type in ('product', 'category', 'product_image', 'profile')),
  entity_id uuid not null,
  change_type text not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists catalogue_change_events_pending_idx
  on public.catalogue_change_events(created_at, id)
  where processed_at is null;

alter table public.catalogue_change_events enable row level security;
revoke all on table public.catalogue_change_events from public, anon, authenticated;
grant select, update, delete on table public.catalogue_change_events to service_role;
grant usage, select on sequence public.catalogue_change_events_id_seq to service_role;

create or replace function public.catalogue_enqueue_product_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity_id uuid;
  v_relevant boolean := false;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_relevant := old.status = 'APPROVED' and old.is_published = true;
    v_entity_id := old.id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    if new.status = 'APPROVED' and new.is_published = true then
      v_relevant := true;
    end if;
    v_entity_id := new.id;
  end if;
  if v_relevant then
    insert into public.catalogue_change_events (entity_type, entity_id, change_type)
    values ('product', v_entity_id, lower(tg_op));
  end if;
  return null;
end;
$$;

create or replace function public.catalogue_enqueue_category_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entity_id uuid;
  v_relevant boolean := false;
begin
  if tg_op = 'INSERT' then
    if new.is_active then
      v_relevant := true;
    end if;
    v_entity_id := new.id;
  elsif tg_op = 'DELETE' then
    if old.is_active then
      v_relevant := true;
    end if;
    v_entity_id := old.id;
  else
    v_relevant := old.is_active or new.is_active;
    v_entity_id := new.id;
  end if;
  if v_relevant then
    insert into public.catalogue_change_events (entity_type, entity_id, change_type)
    values ('category', v_entity_id, lower(tg_op));
  end if;
  return null;
end;
$$;

create or replace function public.catalogue_enqueue_product_image_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if public.product_is_public(new.product_id) then
      insert into public.catalogue_change_events (entity_type, entity_id, change_type)
      values ('product_image', new.product_id, 'insert');
    end if;
  elsif tg_op = 'DELETE' then
    if public.product_is_public(old.product_id) then
      insert into public.catalogue_change_events (entity_type, entity_id, change_type)
      values ('product_image', old.product_id, 'delete');
    end if;
  else
    if old.product_id is distinct from new.product_id then
      if public.product_is_public(old.product_id) then
        insert into public.catalogue_change_events (entity_type, entity_id, change_type)
        values ('product_image', old.product_id, 'update');
      end if;
      if public.product_is_public(new.product_id) then
        insert into public.catalogue_change_events (entity_type, entity_id, change_type)
        values ('product_image', new.product_id, 'update');
      end if;
    elsif public.product_is_public(new.product_id) then
      insert into public.catalogue_change_events (entity_type, entity_id, change_type)
      values ('product_image', new.product_id, 'update');
    end if;
  end if;
  return null;
end;
$$;

create or replace function public.catalogue_enqueue_profile_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.active is distinct from old.active
     and exists (
       select 1 from public.products p
       where p.supplier_id = new.id
         and p.status = 'APPROVED'
         and p.is_published = true
     ) then
    insert into public.catalogue_change_events (entity_type, entity_id, change_type)
    values ('profile', new.id, 'active_change');
  end if;
  return null;
end;
$$;

revoke all on function public.products_require_active_category() from public, anon, authenticated;
revoke all on function public.catalogue_enqueue_product_change() from public, anon, authenticated;
revoke all on function public.catalogue_enqueue_category_change() from public, anon, authenticated;
revoke all on function public.catalogue_enqueue_product_image_change() from public, anon, authenticated;
revoke all on function public.catalogue_enqueue_profile_change() from public, anon, authenticated;

drop trigger if exists catalogue_products_change on public.products;
create trigger catalogue_products_change
  after insert or update or delete on public.products
  for each row execute function public.catalogue_enqueue_product_change();

drop trigger if exists catalogue_categories_change on public.categories;
create trigger catalogue_categories_change
  after insert or update or delete on public.categories
  for each row execute function public.catalogue_enqueue_category_change();

drop trigger if exists catalogue_product_images_change on public.product_images;
create trigger catalogue_product_images_change
  after insert or update or delete on public.product_images
  for each row execute function public.catalogue_enqueue_product_image_change();

drop trigger if exists catalogue_profiles_change on public.profiles;
create trigger catalogue_profiles_change
  after update of active on public.profiles
  for each row execute function public.catalogue_enqueue_profile_change();

commit;

-- Verification (run after applying):
-- select count(*) from public.categories where is_active; -- expected 21
-- select slug, position from public.categories order by position;
-- select tgname from pg_trigger where tgname like 'catalogue_%';
-- select relrowsecurity from pg_class where oid = 'public.catalogue_change_events'::regclass;
