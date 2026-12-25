# Supabase Setup

## 1. Create the project

Create a Supabase project, then add these values to a local `.env.local` file:

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Never place a service-role key or other secret in `VITE_*` variables.

## 2. Run migrations

Run all files in `supabase/migrations/` through the Supabase SQL Editor in this exact numeric order:

1. `001_extensions_and_helpers.sql`
2. `002_profiles_and_suppliers.sql`
3. `003_categories_and_products.sql`
4. `004_commerce_tables.sql`
5. `005_functions_and_rpcs.sql`
6. `006_triggers.sql`
7. `007_storage_policies.sql`
8. `008_rls_policies.sql`
9. `009_indexes_and_grants.sql`
10. `010_single_admin_guard.sql`
11. `011_dashboard_fixes.sql`
12. `012_catalogue_publication_and_snapshots.sql`

All migrations use `begin/commit` where appropriate. Run each file completely before proceeding to the next. Verify live objects before applying pending migrations; the SQL Editor does not automatically populate Supabase CLI migration history.

## 3. Authentication

Enable email/password authentication in Supabase Auth. Configure the site URL and redirect URLs for the deployed domain.

New registrations create only `BUYER` or `SUPPLIER` profiles. The profile trigger does not grant administrator privileges.

## 4. Initial administrator

Administrators sign in at `/admin-login`, which authenticates through Supabase Auth and redirects to `/admin`. Never create administrator accounts through public registration or the browser; new registrations can only be `BUYER` or `SUPPLIER`.

### Recommended: secure server-side provisioning script

The script creates the Auth user if missing, confirms the email, updates the password using the Supabase Admin API, and sets the single dedicated `public.profiles.role = 'ADMIN'` and `active = true`. It never prints the password.

PowerShell example (run locally on your machine, not in the browser):

```powershell
$env:SUPABASE_URL = "https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<server-side service role key>"
npm run admin:provision -- ahmed.code@gmail.com
# Enter the password at the hidden prompt.
Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY
```

Run `010_single_admin_guard.sql` before using the script. If another `ADMIN` profile already exists, the database rejects creating a second one. You may instead set `ADMIN_PASSWORD` in the process environment for one command. Never store the service-role key or admin password in `.env.local`, `.env.example`, `VITE_*` variables, frontend files or Git. Clear the environment variables when finished.

### Alternative: Supabase Dashboard and SQL Editor

This is the recommended path when you do not have a service-role key available locally.

1. In Supabase Dashboard, open **Authentication > Users > Add user**.
2. Create only the dedicated administrator email `ahmed.code@gmail.com` with a unique strong password (minimum 16 characters recommended), enable **Auto Confirm User**, and create the user.
3. Run `supabase/migrations/010_single_admin_guard.sql` once. It creates a unique partial index that prevents a second `ADMIN` profile from existing.
4. In **SQL Editor**, run this transaction to promote exactly the dedicated administrator:

```sql
begin;

do $$
declare
  v_user_id uuid;
  v_email text;
  v_confirmed_at timestamptz;
begin
  select id, lower(email), email_confirmed_at
    into v_user_id, v_email, v_confirmed_at
  from auth.users
  where lower(email) = lower('ahmed.code@gmail.com');

  if v_user_id is null then
    raise exception 'Create ahmed.code@gmail.com in Authentication > Users first. Do not insert into auth.users manually.';
  end if;

  if v_confirmed_at is null then
    raise exception 'Confirm the ahmed.code@gmail.com account under Authentication > Users before promoting it.';
  end if;

  update public.profiles
     set role = 'BUYER'
   where role = 'ADMIN'
     and id <> v_user_id;

  insert into public.profiles (id, email, name, role, active)
  values (v_user_id, v_email, 'Hammer Industrial Admin', 'ADMIN', true)
  on conflict (id) do update
    set email = excluded.email,
        role = 'ADMIN',
        active = true;

  if (select count(*) from public.profiles where role = 'ADMIN') <> 1 then
    raise exception 'Administrator setup verification failed.';
  end if;
end
$$;

select id, email, role, active
from public.profiles
where role = 'ADMIN';

commit;
```

5. Sign in only at `/admin-login` with that email and password. Non-admin accounts are rejected by the admin login flow, route guard, RLS policies, and admin RPC checks.

If no administrator previously existed, the demotion statement updates zero rows. If an old administrator existed, it is demoted to a buyer before the dedicated account is promoted, keeping exactly one administrator profile.

Do not store the admin password in SQL, frontend code, `VITE_*` variables, `.env.local`, documentation, or Git. Never insert directly into `auth.users`; Supabase Auth must create and hash the password.

## 5. Storage

Migration `007_storage_policies.sql` creates and configures:

- `product-images`
- `product-documents`
- `inquiry-attachments`

Review bucket limits and MIME allowlists in Supabase Storage. Product documents remain private; product images use protected access where required by their product status.

## 6. Verification

After running migrations:

1. Start with `npm run dev`.
2. Register a buyer and supplier account.
3. Confirm the profile and supplier rows exist.
4. Submit a supplier product and confirm it is `PENDING`.
5. Provision an administrator and sign in at `/admin-login`.
6. Approve or reject the product.
7. Confirm approved/published products appear in `/marketplace`.
8. Confirm pending and rejected products are not public.
9. Sign out and confirm `/admin` redirects to `/admin-login`.
10. Run `npm run build`.

The SQL has been prepared for migration review but cannot be claimed as tested against a live Supabase project until the migrations are executed in your Supabase environment.
