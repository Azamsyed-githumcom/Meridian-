-- 010_single_admin_guard.sql
-- Enforce at most one ADMIN profile so one dedicated administrator account controls the admin dashboard.

begin;

do $$
begin
  if exists (
    select 1
    from public.profiles
    where role = 'ADMIN'
    group by role
    having count(*) > 1
  ) then
    raise exception 'More than one ADMIN profile exists. Keep one administrator and change the others to BUYER or SUPPLIER before applying this migration.';
  end if;
end
$$;

create unique index if not exists profiles_single_admin_idx
  on public.profiles (role)
  where role = 'ADMIN';

commit;
