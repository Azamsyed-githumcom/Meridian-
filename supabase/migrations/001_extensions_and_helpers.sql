-- 001_extensions_and_helpers.sql
-- Run this file first in the Supabase SQL Editor.

begin;

do $$
begin
  create type public.user_role as enum ('BUYER', 'SUPPLIER', 'ADMIN');
exception
  when duplicate_object then null;
end $$;

create sequence if not exists public.quotation_reference_seq start 101;
create sequence if not exists public.order_number_seq start 1001;
create sequence if not exists public.payout_reference_seq start 1001;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.slugify(p_value text)
returns text
language sql
immutable
set search_path = public
as $$
  select coalesce(
    nullif(
      left(
        trim(both '-' from regexp_replace(lower(coalesce(p_value, '')), '[^a-z0-9]+', '-', 'g')),
        80
      ),
      ''
    ),
    'item'
  );
$$;

create or replace function public.generate_unique_slug(
  p_base text,
  p_table regclass,
  p_column text default 'slug',
  p_exclude uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_candidate text;
  v_root text;
  v_n integer := 2;
  v_exists boolean;
begin
  v_root := public.slugify(p_base);
  v_candidate := v_root;

  loop
    execute format(
      'select exists(select 1 from %s where %I = $1 and ($2::uuid is null or id <> $2::uuid))',
      p_table,
      p_column
    )
    into v_exists
    using v_candidate, p_exclude;

    exit when not v_exists;
    v_candidate := v_root || '-' || v_n::text;
    v_n := v_n + 1;
  end loop;

  return v_candidate;
end;
$$;

create or replace function public.next_quotation_reference()
returns text
language sql
volatile
set search_path = public
as $$
  select 'Q-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.quotation_reference_seq')::text, 4, '0');
$$;

create or replace function public.next_order_number()
returns text
language sql
volatile
set search_path = public
as $$
  select 'HI-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0');
$$;

create or replace function public.next_payout_reference()
returns text
language sql
volatile
set search_path = public
as $$
  select 'PO-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payout_reference_seq')::text, 4, '0');
$$;

commit;
