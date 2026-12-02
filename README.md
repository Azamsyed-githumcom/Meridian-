# Meridian Trade Index

A standalone React + Vite frontend for Meridian's B2B sourcing marketplace.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Frontend-only behavior

The former Next.js, Express, Prisma, and database implementation has been removed. The marketplace catalogue is bundled as curated browser data, while the sourcing list, demo sign-in session, and inquiries use local browser storage. This keeps the design and key interactions available without a backend service.

For demo workspaces, sign in with any email containing `supplier` (supplier workspace) or `admin@meridian.trade` (admin workspace). All other emails open the buyer workspace.

## Project structure

```text
src/
  assets/       # static source assets
  components/   # reusable UI
  hooks/        # browser state providers
  layouts/      # route shells
  pages/        # route-level screens
  styles/       # global CSS
  utils/        # data, formatting, browser adapter
  App.tsx       # routes
  main.tsx      # React entry point
```
