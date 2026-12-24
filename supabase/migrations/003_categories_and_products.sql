-- 003_categories_and_products.sql
-- Categories, products, product media/documents and moderation history.

begin;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image text,
  icon text,
  image_url text,
  position integer not null default 0,
  subcategories jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.categories (slug, name, description, image, position, subcategories)
values
  ('seals-o-rings-gaskets', 'Seals, O-Rings & Gaskets', 'Hydraulic seals, O-rings, gaskets, kits and sealing components for drilling and industrial equipment.', '/images/category-seals.jpg', 1, '["Hydraulic Seals","O-Rings","Gaskets","Seal Kits"]'::jsonb),
  ('bearings-bushings', 'Bearings & Bushings', 'Rolling bearings, bushings, sleeves and power transmission support components.', '/images/category-bearings.jpg', 2, '["Ball Bearings","Roller Bearings","Bushings","Bearing Housings"]'::jsonb),
  ('fasteners-hardware', 'Fasteners & Hardware', 'Bolts, nuts, washers, studs and industrial hardware for heavy equipment.', '/images/category-fasteners.jpg', 3, '["Bolts","Nuts","Washers","Studs"]'::jsonb),
  ('suspension-steering', 'Suspension & Steering', 'Suspension arms, steering linkages, joints, king pins and related undercarriage parts.', '/images/category-suspension.jpg', 4, '["Steering Parts","Suspension Parts","King Pins","Tie Rod Ends"]'::jsonb),
  ('electrical-components', 'Electrical Components', 'Sensors, switches, relays, alternators, starters and electrical system parts.', '/images/category-electrical.jpg', 5, '["Sensors","Switches","Alternators","Starters"]'::jsonb),
  ('wheels-hubs-axles', 'Wheels, Hubs & Axles', 'Wheel hubs, axles, spindles and drivetrain support components.', '/images/category-wheels.jpg', 6, '["Wheel Hubs","Axles","Spindles","Wheel Components"]'::jsonb),
  ('hydraulic-components', 'Hydraulic Components', 'Hydraulic pumps, motors, valves, cylinders and hose assemblies.', '/images/category-hydraulic.jpg', 7, '["Pumps","Motors","Valves","Cylinders"]'::jsonb),
  ('brake-components', 'Brake Components', 'Brake pads, discs, drums, calipers and brake system hardware.', '/images/category-brakes.jpg', 8, '["Brake Pads","Brake Discs","Brake Drums","Calipers"]'::jsonb),
  ('transmission-drivetrain', 'Transmission & Drivetrain', 'Transmission parts, gears, shafts, clutches and drivetrain components.', '/images/category-transmission.jpg', 9, '["Gears","Shafts","Clutches","Transmission Parts"]'::jsonb),
  ('cooling-system-components', 'Cooling System Components', 'Radiators, water pumps, thermostats, fans and cooling system parts.', '/images/category-cooling.jpg', 10, '["Radiators","Water Pumps","Thermostats","Cooling Fans"]'::jsonb),
  ('drilling-feed-system-components', 'Drilling & Feed System Components', 'Components for drilling rigs, feed systems, rotary heads and drilling equipment.', '/images/category-drilling.jpg', 11, '["Drilling Rigs","Feed Systems","Rotary Heads","Drill Strings"]'::jsonb),
  ('fuel-system-components', 'Fuel System Components', 'Fuel pumps, injectors, filters, lines and fuel system accessories.', '/images/category-fuel.jpg', 12, '["Fuel Pumps","Injectors","Fuel Filters","Fuel Lines"]'::jsonb),
  ('engine-components', 'Engine Components', 'Engine parts, gaskets, pistons, valves and service components.', '/images/category-engine.jpg', 13, '["Pistons","Valves","Engine Gaskets","Engine Parts"]'::jsonb),
  ('others', 'Others', 'Industrial parts and components that do not fit a specific category.', '/images/category-others.jpg', 14, '["Industrial Parts","Accessories","Miscellaneous"]'::jsonb)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  image = excluded.image,
  image_url = excluded.image,
  position = excluded.position,
  subcategories = excluded.subcategories;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null unique,
  summary text not null default '',
  description text not null default '',
  price numeric(14, 2) not null default 0 check (price >= 0),
  currency text not null default 'CAD' check (char_length(currency) = 3),
  moq integer not null default 1 check (moq >= 1),
  lead_time text not null default 'Contact for lead time',
  origin text,
  part_number text,
  manufacturer text,
  equipment_brand text,
  equipment_model text,
  part_type text,
  availability text not null default 'ON_REQUEST' check (availability in ('IN_STOCK', 'LOW_STOCK', 'ON_REQUEST', 'OUT_OF_STOCK')),
  specifications jsonb not null default '[]'::jsonb,
  subcategory text,
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED')),
  is_published boolean not null default false,
  rejection_reason text,
  views integer not null default 0 check (views >= 0),
  featured boolean not null default false,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (supplier_id is not null or created_by is not null)
);

create index if not exists products_public_idx on public.products(status, is_published, published_at desc);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_supplier_idx on public.products(supplier_id);
create index if not exists products_created_by_idx on public.products(created_by);
create index if not exists products_slug_idx on public.products(slug);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text,
  storage_path text,
  alt text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  check (url is not null or storage_path is not null)
);

create index if not exists product_images_product_idx on public.product_images(product_id, position);
create index if not exists product_images_storage_idx on public.product_images(storage_path);

create table if not exists public.product_documents (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  storage_path text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now()
);

create index if not exists product_documents_product_idx on public.product_documents(product_id);
create index if not exists product_documents_storage_idx on public.product_documents(storage_path);

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  admin_id uuid references public.profiles(id) on delete set null,
  decision text not null check (decision in ('APPROVED', 'REJECTED')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_product_idx on public.product_reviews(product_id, created_at desc);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_publication_status_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_publication_status_check
      check (is_published = false or status = 'APPROVED');
  end if;
end $$;

create or replace function public.set_product_slug()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.slug is null or trim(new.slug) = '' then
    new.slug := public.generate_unique_slug(new.name, 'public.products'::regclass, 'slug', new.id);
  end if;
  return new;
end;
$$;

create or replace function public.products_guard_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_elevated() or public.is_admin() then
    if new.status = 'APPROVED' and new.is_published then
      new.published_at := coalesce(new.published_at, now());
      new.reviewed_at := coalesce(new.reviewed_at, now());
    end if;
    return new;
  end if;

  if not public.is_supplier() then
    raise exception 'Only supplier accounts can submit products.' using errcode = '42501';
  end if;

  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  new.supplier_id := auth.uid();
  new.created_by := coalesce(new.created_by, auth.uid());
  new.status := case when new.status = 'DRAFT' then 'DRAFT' else 'PENDING' end;
  new.is_published := false;
  new.featured := false;
  new.views := 0;
  new.rejection_reason := null;
  new.reviewed_at := null;
  new.published_at := null;
  if new.status = 'PENDING' then
    new.submitted_at := coalesce(new.submitted_at, now());
  end if;
  return new;
end;
$$;

create or replace function public.products_guard_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_content_changed boolean;
begin
  if public.is_elevated() or public.is_admin() or public.is_server_rpc() then
    if new.status = 'APPROVED' and new.is_published then
      new.published_at := coalesce(new.published_at, now());
      new.reviewed_at := coalesce(new.reviewed_at, now());
    elsif new.status <> 'APPROVED' or new.is_published = false then
      new.published_at := null;
    end if;
    return new;
  end if;

  if auth.uid() is null or old.supplier_id is distinct from auth.uid() then
    raise exception 'Not allowed to update this product.' using errcode = '42501';
  end if;
  if not public.is_supplier() then
    raise exception 'Only supplier accounts can update products.' using errcode = '42501';
  end if;

  v_content_changed :=
    new.name is distinct from old.name
    or new.summary is distinct from old.summary
    or new.description is distinct from old.description
    or new.category_id is distinct from old.category_id
    or new.price is distinct from old.price
    or new.currency is distinct from old.currency
    or new.moq is distinct from old.moq
    or new.lead_time is distinct from old.lead_time
    or new.origin is distinct from old.origin
    or new.part_number is distinct from old.part_number
    or new.manufacturer is distinct from old.manufacturer
    or new.equipment_brand is distinct from old.equipment_brand
    or new.equipment_model is distinct from old.equipment_model
    or new.part_type is distinct from old.part_type
    or new.availability is distinct from old.availability
    or new.subcategory is distinct from old.subcategory
    or new.specifications is distinct from old.specifications;

  new.supplier_id := old.supplier_id;
  new.created_by := old.created_by;
  new.views := old.views;
  new.featured := old.featured;
  new.reviewed_at := old.reviewed_at;
  new.rejection_reason := old.rejection_reason;

  if old.status = 'APPROVED' and v_content_changed then
    new.status := 'PENDING';
    new.is_published := false;
    new.published_at := null;
    new.reviewed_at := null;
    new.submitted_at := now();
  else
    new.status := old.status;
    new.is_published := old.is_published;
    new.published_at := old.published_at;
  end if;

  return new;
end;
$$;

drop trigger if exists products_set_slug on public.products;
create trigger products_set_slug
  before insert on public.products
  for each row execute function public.set_product_slug();

drop trigger if exists products_guard_insert on public.products;
create trigger products_guard_insert
  before insert on public.products
  for each row execute function public.products_guard_insert();

drop trigger if exists products_guard_update on public.products;
create trigger products_guard_update
  before update on public.products
  for each row execute function public.products_guard_update();

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create or replace function public.review_product_media_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
begin
  if public.is_elevated() or public.is_admin() or public.is_server_rpc() then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  v_product_id := coalesce(new.product_id, old.product_id);
  if v_product_id is not null then
    update public.products
    set status = 'PENDING',
        is_published = false,
        submitted_at = now(),
        reviewed_at = null,
        published_at = null,
        rejection_reason = null
    where id = v_product_id
      and supplier_id = auth.uid()
      and status = 'APPROVED';
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists product_images_review_change on public.product_images;
create trigger product_images_review_change
  before insert or update or delete on public.product_images
  for each row execute function public.review_product_media_change();

drop trigger if exists product_documents_review_change on public.product_documents;
create trigger product_documents_review_change
  before insert or update or delete on public.product_documents
  for each row execute function public.review_product_media_change();

commit;
