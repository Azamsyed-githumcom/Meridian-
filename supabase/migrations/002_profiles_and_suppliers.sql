-- 002_profiles_and_suppliers.sql
-- Profiles, suppliers, role helpers, signup trigger and session helpers.

begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null default '',
  role public.user_role not null default 'BUYER',
  phone text not null default '',
  company text not null default '',
  title text not null default '',
  location text not null default '',
  city text not null default '',
  bio text not null default '',
  avatar text,
  avatar_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists country text not null default '';

create index if not exists profiles_role_idx on public.profiles(role);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  slug text not null unique,
  company_name text not null,
  tagline text not null default '',
  description text not null default '',
  specialties text not null default '',
  logo text,
  cover text,
  hero_image_url text,
  logo_url text,
  contact_name text not null default '',
  address text not null default '',
  business_type text not null default '',
  location text not null default '',
  country text not null default '',
  city text not null default '',
  phone text not null default '',
  email text not null default '',
  website text not null default '',
  founded integer,
  employees text not null default '',
  certifications jsonb not null default '[]'::jsonb,
  capabilities jsonb not null default '[]'::jsonb,
  industries jsonb not null default '[]'::jsonb,
  response_time text not null default '24h',
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists suppliers_verified_idx on public.suppliers(verified);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN' and active = true
  );
$$;

create or replace function public.is_supplier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'SUPPLIER' and active = true
  );
$$;

create or replace function public.is_buyer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'BUYER' and active = true
  );
$$;

create or replace function public.current_user_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(email) from public.profiles where id = auth.uid() and active = true;
$$;

create or replace function public.is_elevated()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.role(), '') = 'service_role'
    or (
      coalesce(current_setting('request.jwt.claims', true), '') = ''
      and current_user in ('postgres', 'supabase_admin')
    );
$$;

create or replace function public.is_server_rpc()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(current_setting('app.rpc', true), '') = 'on';
$$;

create or replace function public.promote_user_to_admin(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'No auth user found for email: %', p_email;
  end if;

  update public.profiles set role = 'ADMIN', active = true where id = v_id;
end;
$$;

revoke all on function public.promote_user_to_admin(text) from public;
revoke all on function public.promote_user_to_admin(text) from anon;
revoke all on function public.promote_user_to_admin(text) from authenticated;

create or replace function public.set_supplier_slug()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.slug is null or trim(new.slug) = '' then
    new.slug := public.generate_unique_slug(new.company_name, 'public.suppliers'::regclass, 'slug', new.id);
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role := 'BUYER';
  v_name text;
  v_company text;
  v_phone text;
  v_supplier_id uuid;
begin
  if upper(coalesce(new.raw_user_meta_data->>'role', 'BUYER')) = 'SUPPLIER' then
    v_role := 'SUPPLIER';
  end if;

  v_name := coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1));
  v_company := coalesce(new.raw_user_meta_data->>'company', '');
  v_phone := coalesce(new.raw_user_meta_data->>'phone', '');

  insert into public.profiles (id, email, name, role, phone, company)
  values (new.id, lower(coalesce(new.email, '')), v_name, v_role, v_phone, v_company)
  on conflict (id) do nothing;

  if v_role = 'SUPPLIER' then
    insert into public.suppliers (user_id, company_name, slug, email, phone, description)
    values (
      new.id,
      coalesce(nullif(v_company, ''), v_name || ' Supplies'),
      public.generate_unique_slug(coalesce(nullif(v_company, ''), v_name || ' Supplies'), 'public.suppliers'::regclass, 'slug', null),
      lower(coalesce(new.email, '')),
      v_phone,
      'Supplier profile pending completion.'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.profiles_protect_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_elevated() or public.is_admin() then
    return new;
  end if;

  if new.role <> old.role or new.active <> old.active or new.email <> old.email then
    raise exception 'Only administrators can change role, active status or email.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.suppliers_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_elevated() or public.is_admin() then
    return new;
  end if;

  if new.verified <> old.verified then
    raise exception 'Only administrators can change supplier verification.' using errcode = '42501';
  end if;

  new.user_id := old.user_id;
  new.slug := old.slug;
  return new;
end;
$$;

drop trigger if exists suppliers_set_slug on public.suppliers;
create trigger suppliers_set_slug
  before insert or update of company_name, slug on public.suppliers
  for each row execute function public.set_supplier_slug();

drop trigger if exists suppliers_updated_at on public.suppliers;
create trigger suppliers_updated_at
  before update on public.suppliers
  for each row execute function public.set_updated_at();

drop trigger if exists suppliers_guard on public.suppliers;
create trigger suppliers_guard
  before update on public.suppliers
  for each row execute function public.suppliers_guard();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.profiles_protect_privileges();

drop view if exists public.public_suppliers;
create view public.public_suppliers
with (security_barrier = true)
as
select
  s.id,
  s.user_id,
  s.slug,
  s.company_name,
  s.tagline,
  s.description,
  s.specialties,
  s.logo,
  s.logo_url,
  s.hero_image_url,
  s.cover,
  s.location,
  s.address,
  s.country,
  s.city,
  s.phone,
  s.email,
  s.website,
  s.founded,
  s.employees,
  s.certifications,
  s.capabilities,
  s.industries,
  s.response_time,
  s.contact_name,
  s.business_type,
  s.verified,
  s.created_at,
  s.updated_at,
  p.name as profile_name,
  p.company as profile_company,
  p.city as profile_city,
  p.country as profile_country
from public.suppliers s
join public.profiles p on p.id = s.user_id and p.active = true
where p.role = 'SUPPLIER';

revoke all on public.public_suppliers from public;
grant select on public.public_suppliers to anon, authenticated;

commit;
