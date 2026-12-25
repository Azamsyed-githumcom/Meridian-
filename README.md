# Hammer Industrial

Industrial replacement-parts supplier website built with React and Vite. The public site includes a source-based parts catalogue, category and part-number search, part details, quote requests with attachments, and an operations-oriented admin workspace.

## Run locally

```bash
npm install
npm run dev
```

## Build and run

```bash
npm run build
npm test
```

### Hostinger Node.js deployment

The production runtime is a Node.js server (`npm start` / `node server/index.mjs`) that serves `dist`, the published catalogue snapshot, private product-image redirects, and the optional protected catalogue-regeneration endpoint. Configure the Hostinger Node.js application to run `npm install`, `npm run build`, and `npm start` on a port provided through `PORT`.

Required server-only environment variables:

- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (never expose these to browser code)
- `SUPABASE_PRODUCT_IMAGES_BUCKET` (defaults to `product-images`)
- `CATALOGUE_STORAGE_DIR` pointing to a persistent writable directory outside the deployment artifact when possible (default `storage/catalogue`)
- `CATALOGUE_ADMIN_TOKEN` only if the manual `POST /api/internal/catalogue/regenerate` endpoint should be enabled

The server starts a background catalogue worker by default (`ENABLE_CATALOGUE_WORKER=true`). It polls the Supabase outbox table and publishes immutable snapshot versions atomically to `manifest.json` and `versions/<revision>.json`, with last-known-good recovery and a periodic max-age refresh (`CATALOGUE_MAX_AGE_SECONDS`). If the Node host does not keep background workers or persistent filesystem storage, enable the worker only after confirming Hostinger plan support; the browser safely falls back to the static catalogue files while a snapshot is unavailable.

Catalogue environment variables and safe defaults are listed in `.env.example`. Run `npm run test:catalogue` to execute server snapshot, recovery, worker, media-security, and HTTP tests.

## Data and authentication

The public parts catalogue is a static dataset generated from the client's workbook and served from `public/catalogue/products.json` (plus `public/catalogue/client-inventory.json`). The Node snapshot pipeline merges both static sources without modifying or deleting them, adds eligible published database products, and excludes pending, unpublished, inactive-category and inactive-supplier records. Public pages load the published snapshot first and only fall back to the merged static files when no snapshot is available.

Apply pending additive migrations in order, including `supabase/migrations/012_catalogue_publication_and_snapshots.sql`, before enabling the catalogue worker. Existing API-backed admin, supplier, buyer and quotation workflows remain separate.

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
