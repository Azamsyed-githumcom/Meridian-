-- 006_triggers.sql
-- Cross-table triggers and updated_at maintenance.

begin;

drop trigger if exists inquiries_updated_at on public.inquiries;
create trigger inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

drop trigger if exists quotations_updated_at on public.quotations;
create trigger quotations_updated_at
  before update on public.quotations
  for each row execute function public.set_updated_at();

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists cart_items_updated_at on public.cart_items;
create trigger cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

drop trigger if exists conversations_updated_at on public.conversations;
create trigger conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

drop trigger if exists supplier_payouts_updated_at on public.supplier_payouts;
create trigger supplier_payouts_updated_at
  before update on public.supplier_payouts
  for each row execute function public.set_updated_at();

drop trigger if exists supplier_settings_updated_at on public.supplier_settings;
create trigger supplier_settings_updated_at
  before update on public.supplier_settings
  for each row execute function public.set_updated_at();

create or replace function public.profiles_link_leads()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'BUYER' then
    perform public.link_leads_to_buyer(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_link_leads on public.profiles;
create trigger profiles_link_leads
  after insert on public.profiles
  for each row execute function public.profiles_link_leads();

create or replace function public.create_supplier_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.supplier_settings (supplier_id)
  values (new.user_id)
  on conflict (supplier_id) do nothing;
  return new;
end;
$$;

drop trigger if exists suppliers_create_settings on public.suppliers;
create trigger suppliers_create_settings
  after insert on public.suppliers
  for each row execute function public.create_supplier_settings();

commit;
