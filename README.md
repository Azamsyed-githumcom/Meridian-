# Northstar Industrial Parts & Supply

Industrial replacement-parts supplier website built with React and Vite. The public site includes part-number search, equipment/manufacturer/availability filters, part dossiers, quote requests with attachments, and an operations-oriented admin workspace.

## Run locally

```bash
npm install
npm run dev
```

## Current data adapter

This repository contains only a Vite frontend; no Express server, Prisma schema, or database was present to retain or extend. To keep the complete interaction flow usable, `src/utils/api.ts` is a browser-local API adapter with seeded industrial records in `src/utils/mockData.ts`. Quote requests, attachments metadata, session state, and quote lists persist in browser storage.

The routes and API-shaped calls are deliberately structured for a later Express/Prisma replacement. Connect those routes to the production service when its schema and credentials are available.

For the demo operations workspace, sign in as `admin@northstarparts.ca`. Any email containing `supplier` opens a supplier workspace; other addresses open a buyer account.
