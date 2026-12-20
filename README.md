# Hammer Industrial

Industrial replacement-parts supplier website built with React and Vite. The public site includes part-number search, equipment/manufacturer/availability filters, part dossiers, quote requests with attachments, and an operations-oriented admin workspace.

## Run locally

```bash
npm install
npm run dev
```

## Deploy to Netlify

Use `npm run build` as the build command and `dist` as the publish directory. The `public/_redirects` rule is copied into the build output and serves the React app for direct requests to client-side routes, so refreshing a nested page does not return Netlify's 404 page.

## Data and authentication

The frontend talks to the API through `src/utils/api.ts`. No demo products or demo suppliers are seeded: the catalogue contains only admin-created categories and supplier submissions that an admin has approved. A fresh local build therefore starts with an empty public catalogue, supplier directory and category navigation until an admin adds categories and approves products.

Browser-local development state (session, cart and quote drafts) is kept in `localStorage` under `hi-v2-*` keys.

### Admin bootstrap

Sign in at `/login` with:

- Email: `admin@hammerindustrial.com`
- Password: `Admin@123`

The role is resolved from the stored account; the role selector on the sign-in form does not grant admin access.

### Admin workflows

- **Categories** — create and order the categories used across the public site.
- **Reviews** — review supplier submissions; approve or reject them. Approved products appear in the catalogue, on category pages and on supplier profiles.
- **Products** — maintain approved products, featured flags and availability.
- **Users** — manage registered buyers and suppliers, including verification.
- **Reference data** — maintain manufacturers, brands, machinery and inventory metadata used by filters.

### Google sign-in

Google sign-in is disabled in this local build. Use email and password credentials on the sign-in and registration forms.
