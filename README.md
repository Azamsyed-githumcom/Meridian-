# Hammer Industrial

Industrial replacement-parts supplier website built with React and Vite. The public site includes a source-based parts catalogue, category and part-number search, part details, quote requests with attachments, and an operations-oriented admin workspace.

## Run locally

```bash
npm install
npm run dev
```

## Deploy to Netlify

Use `npm run build` as the build command and `dist` as the publish directory. The `public/_redirects` rule is copied into the build output and serves the React app for direct requests to client-side routes, so refreshing a nested page does not return Netlify's 404 page.

## Data and authentication

The public parts catalogue is a static dataset generated from the client's workbook and served from `public/catalogue/products.json`. Public category navigation and pages use the 14 catalogue categories in `src/utils/siteData.ts`. The existing API-backed admin and supplier product-management workflows remain separate and unchanged; the supplier directory and account features continue to use the API through `src/utils/api.ts`.

To regenerate the static parts dataset from the source workbook on Windows:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\import-parts-catalogue.ps1 -WorkbookPath "C:\path\to\parts-catalogue.xlsx"
```

The importer writes publishable, confidently categorized parts to `public/catalogue/products.json`. Ambiguous records, missing descriptions and conflicting duplicate descriptions go to `catalogue/review-parts.json`, which is not copied into the public build. The workbook currently has no product images, prices, availability or technical specifications; these remain unavailable in the public catalogue rather than being inferred.

Browser-local development state (session, cart and quote drafts) is kept in `localStorage` under `hi-v2-*` keys.

### Admin bootstrap

Administrators sign in at `/admin-login`. Admin accounts are provisioned server-side with the Supabase service-role key; passwords are never stored in this repository, browser code or `VITE_*` variables. Migration `010_single_admin_guard.sql` and RLS ensure only one `ADMIN` profile can exist.

See `SUPABASE_SETUP.md` section 4 for the secure provisioning steps. Buyer and supplier accounts are rejected from admin authentication and cannot access `/admin` routes or privileged operations; administrator accounts are rejected from the public login flow.

### Admin workflows

- **Categories** — create and order the categories used across the public site.
- **Reviews** — review supplier submissions; approve or reject them. Approved products appear in the catalogue, on category pages and on supplier profiles.
- **Products** — maintain approved products, featured flags and availability.
- **Users** — manage registered buyers and suppliers, including verification.
- **Reference data** — maintain manufacturers, brands, machinery and inventory metadata used by filters.

### Google sign-in

Google sign-in is disabled in this local build. Use email and password credentials on the sign-in and registration forms.
